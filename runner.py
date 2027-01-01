"""Restricted teaching interpreter: explicit AST evaluation against local pandas objects."""
import ast
import collections
import json
import math
import operator

import sqlite3
import sys
import warnings
from pathlib import Path


warnings.filterwarnings("ignore")
import pandas as pd
import numpy as np

ROOT = Path(__file__).resolve().parent
class LessonError(Exception):
    pass

def dataset(extra=False, experiment=False):
    db = sqlite3.connect(":memory:")
    try:
        for filename in (["experiment.sql"] if experiment else ["shop.sql"] + (["extra.sql"] if extra else [])):
            db.executescript((ROOT / filename).read_text())
        if extra and not experiment:
            # Hidden pandas cases. Exercise exact thresholds, ties, out-of-order
            # IDs and a December cohort. Keep each amount equal to its lines.
            db.executescript("""
              INSERT INTO products VALUES
                (21,'Большой экран','Экраны',70000,0),
                (22,'Панель','Экраны',32500,2),
                (23,'Контроллер','Игры',4900,2),
                (24,'Переходник','Аксессуары',1550,2);
              INSERT INTO customers VALUES
                (0,'Никита','Омск','2025-01-01',NULL,NULL),
                (17,'Анна','Казань','2025-12-31','ann17@shop.test',3),
                (18,'Елена','Тула','2025-02-04','lena@shop.test',NULL),
                (19,'Кирилл','Орёл','2025-01-07',NULL,NULL);
              INSERT INTO orders VALUES
                (98,9,'2025-04-20','paid',0),
                (99,1,'2025-05-05','paid',0),
                (146,5,'2025-04-25','pending',0),
                (147,5,'2025-04-24','cancelled',0),
                (148,1,'2025-01-04','paid',0),
                (149,9,'2025-04-20','paid',0),
                (150,17,'2026-01-01','paid',0),
                (151,18,'2025-02-06','paid',0),
                (152,19,'2025-01-17','paid',0);
              INSERT INTO order_items VALUES
                (98,6,1,600),(99,1,1,4900),(146,15,1,3000),
                (147,15,1,2000),(148,1,1,4900),(148,6,2,600),
                (149,18,1,5000),(150,23,1,4900),(151,3,1,1800),
                (152,3,1,1800);
              UPDATE order_items SET unit_price=450 WHERE order_id=109 AND product_id=6;
              UPDATE orders SET amount=(SELECT SUM(quantity*unit_price)
                FROM order_items WHERE order_id=orders.id)
                WHERE id IN (98,99,109,146,147,148,149,150,151,152);
            """)
        names = ("assignments","events") if experiment else ("products","orders","customers","order_items")
        return {k:pd.read_sql_query("SELECT * FROM "+k,db) for k in names}
    finally:
        db.close()

def value(x):
    if x is None or x is pd.NA or x is pd.NaT: return None
    if isinstance(x,(int,bool,str)): return x
    if isinstance(x,(float,np.floating)): return float(x) if math.isfinite(x) else None
    if isinstance(x,np.integer): return int(x)
    if isinstance(x,np.bool_): return bool(x)
    if isinstance(x,(pd.Timestamp,np.datetime64)): return str(x).removesuffix(" 00:00:00")
    return str(x)[:200]

def table(x, final=False):
    if isinstance(x, pd.Series):
        x=x.to_frame(name=x.name if x.name is not None else "value")
    elif isinstance(x,pd.Index):
        x=x.to_frame(index=False)
    elif not isinstance(x,pd.DataFrame):
        if isinstance(x,(str,int,float,bool,np.generic,pd.Timestamp)) or x is None:
            x=pd.DataFrame({"value":[x]})
        else: return None
    if len(x.columns)>40 or len(x)>4000: raise LessonError("Слишком большая таблица. Уточните ключи соединения или ограничьте результат.")
    if final and len(x)>400: raise LessonError("В выводе допускается до 400 строк. Добавьте .head(400) или группировку.")
    idx=x.index[:400]
    grid={"cols":[str(c) for c in x.columns],"rows":[[value(c) for c in row] for row in x.head(400).itertuples(index=False,name=None)],
          "index":[value(i) for i in idx],"types":[str(t) for t in x.dtypes],"clipped":len(x)>400}
    if len(json.dumps(grid,ensure_ascii=False))>240000: raise LessonError("Результат слишком велик для просмотра.")
    return grid

OPS={ast.Add:operator.add,ast.Sub:operator.sub,ast.Mult:operator.mul,ast.Div:operator.truediv,
     ast.FloorDiv:operator.floordiv,ast.BitAnd:operator.and_,ast.BitOr:operator.or_,ast.Eq:operator.eq,ast.NotEq:operator.ne,
     ast.Lt:operator.lt,ast.LtE:operator.le,ast.Gt:operator.gt,ast.GtE:operator.ge,ast.Invert:operator.invert,
     ast.USub:operator.neg,ast.UAdd:operator.pos}
METHODS=set("""head tail sort_values sort_index reset_index set_index rename copy assign drop dropna isna isnull notna notnull
 fillna drop_duplicates duplicated isin between clip where mask astype replace round abs nunique unique count size
 sum mean std var median min max prod cumsum cummax rank groupby agg aggregate merge join pivot pivot_table unstack
 shift diff pct_change rolling expanding first last to_frame to_period strftime floor upper lower strip capitalize
 startswith endswith contains endswith len slice get split nlargest nsmallest idxmax idxmin value_counts transform
 any all all level squeeze tolist to_list""".split())
ATTRS=set("loc iloc dt str month day year weekday date dayofweek days quarter columns dtype dtypes index shape size T name".split())
PD=set("merge concat to_datetime to_numeric pivot_table DataFrame Series isna notna Timestamp Timedelta crosstab".split())
AGG=set("size count nunique sum mean std var median min max first last prod any all cumsum cummax".split())
INFO={
 'loc':('Отбор по меткам','Выбираем строки по условию или меткам, затем нужные поля.'),
 'iloc':('Позиции','Позиции начинаются с нуля. Правая граница среза не входит в результат.'),
 'sort_values':('Сортировка','Порядок строк меняется. Исходные индексы остаются с ними.'),
 'groupby':('Группы','Показано число строк с каждым ключом. Далее pandas применит функцию к каждой группе.'),
 'merge':('Соединение','Сопоставляем строки по ключу. Повтор ключа справа может увеличить число строк.'),
 'join':('Соединение','Сопоставляем строки по ключу или индексу.'),
 'drop_duplicates':('Без повторов','Для совпадающих ключей оставляем строки по правилу keep.'),
 'dropna':('Без пропусков','Удаляем строки или столбцы с пропусками по выбранному правилу.'),
 'fillna':('Заполнение','Заменяем пропуски. Заполненные значения сохраняются.'),
 'agg':('Агрегация','Вычисляем указанные показатели в каждой группе.'),
 'assign':('Новые поля','Считаем выражения и добавляем или обновляем столбцы.'),
 'reset_index':('Индекс','Создаём индекс с нуля. Старый индекс становится полем, если не задан drop=True.'),
 'to_datetime':('Даты','Разбираем значения как даты для дальнейших расчётов.'),
 'shift':('Сдвиг','Сдвигаем значения в текущем порядке строк. На свободных позициях возможны пропуски.'),
 'rolling':('Окно','Окно задаёт набор соседних значений для расчёта.'),
 'pivot_table':('Сводная','Переносим значения ключа в заголовки и считаем итоги по пересечениям.'),
 'head':('Первые строки','Берём начало текущей таблицы в её текущем порядке.'),
 'isin':('Проверка списка','True означает, что значение входит в список.'),
 'isna':('Пропуски','True соответствует пропущенным значениям.'),
 'notna':('Заполненные поля','True соответствует заполненным значениям.'),
 'filter':('Отбор строк','Сравните входную таблицу с тем, что осталось после применения маски.'),
 'select':('Выбор','Оставляем нужные поля или строки. Индекс может отличаться от номера строки.'),
 'mask':('Условие','Маска содержит True для совпадений и False для остальных строк.'),
 'calc':('Вычисление','Применяем операцию к значениям. При работе с Series важны совпадающие индексы.'),
 'update':('Запись','Сохраняем вычисленные значения в таблице по индексам строк.'),
 'source':('Источник','Начинаем с данных магазина или эксперимента. Слева показан индекс pandas.'),
 'output':('Результат','Получаем результат последнего вычисления.')}
class Runner:
    def __init__(self,code,frames,trace):
        self.code=code
        self.env=frames
        self.inputs=set(frames)
        self.steps=[]
        self.trace=trace
        self.line=1
        self.shown=set()
        self.cost=0
    def describe(self,x,node,kind,caption=None):
        if not self.trace: return x
        if len(self.steps)>=70: raise LessonError("Для разбора оставьте до 70 действий.")
        if kind=="groupby":
            preview=x.size()
            if isinstance(preview,pd.Series): preview=preview.rename("Строк в группе").reset_index()
        elif kind=="rolling":
            preview=x.obj
        else: preview=x
        g=table(preview)
        if g is None:return x
        start=sum(len(z) for z in self.code.splitlines(True)[:node.lineno-1])
        head=self.code.splitlines()[node.lineno-1].encode()[:node.col_offset].decode()
        start=len(self.code[:start]+head)
        fragment=ast.get_source_segment(self.code,node) or ""
        pos=len(self.code[:start].encode("utf-16-le"))//2
        label,desc=INFO.get(kind,(kind,"Применяем метод ."+kind+"() к текущим данным."))
        if self.steps and self.steps[-1]["grid"]==g and kind in ("output","select"):return x
        self.cost+=len(json.dumps(g,ensure_ascii=False))
        if self.cost>1500000: raise LessonError("Сократите цепочку или число отображаемых строк.")
        self.steps.append(dict(label=caption or label,explain=desc,code=fragment,grid=g,focus=[pos,pos+len(fragment.encode("utf-16-le"))//2],op=kind,table=""))
        return x
    def eval(self,n):
        self.line=getattr(n,"lineno",self.line)
        if isinstance(n,ast.Name):
            if n.id not in self.env: raise LessonError("Неизвестное имя "+n.id+". Проверьте переменную и названия таблиц.")
            obj=self.env[n.id]
            if n.id in self.inputs and n.id not in self.shown:
                self.shown.add(n.id)
                self.describe(obj,n,"source",n.id)
            return obj
        if isinstance(n,ast.Constant) and isinstance(n.value,(str,int,float,bool,type(None))):
            if isinstance(n.value,(int,float)) and abs(n.value)>1e10: raise LessonError("Слишком большое число.")
            if isinstance(n.value,str) and len(n.value)>500:raise LessonError("Слишком длинный текст.")
            return n.value
        if isinstance(n,(ast.List,ast.Tuple)):
            a=[self.eval(i) for i in n.elts]
            return tuple(a) if isinstance(n,ast.Tuple) else a
        if isinstance(n,ast.Dict):return {self.eval(k):self.eval(v) for k,v in zip(n.keys,n.values)}
        if isinstance(n,ast.Slice):return slice(*(self.eval(i) if i else None for i in (n.lower,n.upper,n.step)))
        if isinstance(n,ast.Subscript):
            obj=self.eval(n.value)
            kind=n.value.attr if isinstance(n.value,ast.Attribute) and n.value.attr in ("loc","iloc") else "select"
            origin=obj.obj if kind in ("loc","iloc") else obj
            original=table(origin) if self.trace and isinstance(origin,pd.DataFrame) else None
            key=self.eval(n.slice)
            selector=key[0] if isinstance(key,tuple) and key else key
            filtering=isinstance(selector,pd.Series) and pd.api.types.is_bool_dtype(selector)
            prior=len(self.steps)
            result=self.describe(obj[key],n,"filter" if filtering else kind)
            if filtering and original and len(self.steps)>prior:
                for idx in reversed(range(prior)):
                    if self.steps[idx]["grid"]==original:
                        self.steps[-1]["parent"]=idx
                        break
            return result
        if isinstance(n,ast.Attribute):
            if isinstance(n.value,ast.Name) and n.value.id=="pd" and n.attr in ("NA","NaT"):return getattr(pd,n.attr)
            obj=self.eval(n.value)
            if n.attr.startswith("_"):raise LessonError("Внутренние поля недоступны.")
            if isinstance(obj,pd.DataFrame) and n.attr in obj.columns and n.attr not in ATTRS:
                return self.describe(obj[n.attr],n,"select")
            if n.attr in ATTRS:
                v=getattr(obj,n.attr)
                if callable(v) and n.attr not in ("iloc","loc","str","dt"):raise LessonError("Используйте метод со скобками.")
                return self.describe(v,n,"select") if n.attr not in ("str","dt","iloc","loc") else v
        if isinstance(n,ast.UnaryOp) and type(n.op) in OPS:
            return self.describe(OPS[type(n.op)](self.eval(n.operand)),n,"calc")
        if isinstance(n,(ast.BinOp,ast.Compare)):
            test=isinstance(n,ast.Compare)
            if test and len(n.ops)!=1: raise LessonError("Для интервала используйте .between() или (условие) & (условие).")
            op=type(n.ops[0] if test else n.op)
            if op not in OPS:raise LessonError("Используйте арифметику, сравнения, & или |.")
            left=self.eval(n.left)
            right=self.eval(n.comparators[0] if test else n.right)
            if op==ast.Mult:
                for a,b in ((left,right),(right,left)):
                    if isinstance(a,(str,tuple,list)) or (isinstance(a,pd.Series) and not pd.api.types.is_numeric_dtype(a)):
                        raise LessonError("Умножение доступно для числовых столбцов.")
            if op==ast.Add and isinstance(left,(str,tuple,list)) and isinstance(right,type(left)) and len(left)+len(right)>2000:raise LessonError("Слишком длинная последовательность.")
            return self.describe(OPS[op](left,right),n,"mask" if test else "calc")
        if isinstance(n,ast.Call):
            if isinstance(n.func,ast.Name) and n.func.id in ("len","round","abs","print"):
                args=[self.eval(z) for z in n.args]
                if n.func.id=="print":return args[0]
                return self.describe({"len":len,"round":round,"abs":abs}[n.func.id](*args),n,"calc")
            if not isinstance(n.func,ast.Attribute):raise LessonError("Здесь доступны методы pandas, len, abs, round и print.")
            method=n.func.attr
            if isinstance(n.func.value,ast.Name) and n.func.value.id=="pd" and method in PD: obj=pd
            else:
                if method not in METHODS:raise LessonError("Метод ."+method+"() недоступен в учебном режиме. Откройте памятку.")
                obj=self.eval(n.func.value)
            args=[self.eval(i) for i in n.args]
            kwargs={k.arg:self.eval(k.value) for k in n.keywords if k.arg and not k.arg.startswith("_")}
            if len(kwargs)!=len(n.keywords) or kwargs.get("inplace"):raise LessonError("Сохраните результат в переменную без inplace=True.")
            if method in ("aggregate","agg","transform","pivot_table","crosstab"):
                def check(v):
                    if isinstance(v,dict):return all(check(i) for i in v.values())
                    if isinstance(v,(list,tuple)):return all(check(i) for i in v)
                    return isinstance(v,str) and v in AGG
                funcs=args[:1] if method in ("aggregate","agg","transform") else []
                funcs += [kwargs[k] for k in ("aggfunc","func") if k in kwargs]
                if method in ("aggregate","agg","transform"):
                    funcs += [v[1] for v in kwargs.values() if isinstance(v,tuple) and len(v)==2]
                if not all(check(i) for i in funcs):raise LessonError("Используйте простые агрегаты, например sum, count, mean.")
            if method=="merge":
                other=args[0] if args else kwargs.get("right")
                if hasattr(other,"__len__") and obj is not pd and len(obj)*len(other)>400000:raise LessonError("Слишком большая промежуточная таблица.")
            if method in ("contains","replace") and isinstance(obj,pd.core.strings.accessor.StringMethods):
                kwargs["regex"]=False
            result=getattr(obj,method)(*args,**kwargs)
            return self.describe(result,n,method)
        raise LessonError("Используйте присваивания и выражения pandas. Циклы, произвольные функции, файлы и сеть недоступны.")
    def run(self):
        if len(self.code)>12000:raise LessonError("Сократите код до 12 000 символов.")
        nodes=ast.parse(self.code)
        if len(list(ast.walk(nodes)))>700:raise LessonError("Разделите вычисление на несколько задач.")
        last=None
        for n in nodes.body:
            self.line=n.lineno
            if isinstance(n,ast.Import) and len(n.names)==1 and n.names[0].name=="pandas" and n.names[0].asname=="pd": continue
            if isinstance(n,ast.Expr):
                last=self.eval(n.value)
            elif isinstance(n,ast.Assign) and len(n.targets)==1:
                t=n.targets[0]
                x=self.eval(n.value)
                if isinstance(t,ast.Name) and not t.id.startswith("_") and t.id!="pd":
                    self.env[t.id]=last=x
                    self.shown.add(t.id)
                elif isinstance(t,ast.Subscript) and isinstance(t.value,ast.Name):
                    last=self.eval(t.value)
                    key=self.eval(t.slice)
                    if not isinstance(last,pd.DataFrame) or not isinstance(key,str):raise LessonError("Новая колонка записывается как df['имя'] = выражение.")
                    last[key]=x
                    self.describe(last,n,"update")
                else:raise LessonError("Задайте имя переменной или столбец таблицы.")
            else:raise LessonError("Используйте строки вида df = products.copy(). pandas уже импортирован как pd.")
        if not nodes.body or last is None: raise LessonError("Введите код, который вернёт таблицу, столбец или число.")
        if isinstance(last,(list,tuple,np.ndarray)):last=pd.Series(last,name="value")
        grid=table(last,True)
        if grid is None:raise LessonError("Завершите вычисление. Например, после groupby добавьте .size() или .sum().")
        self.describe(last,nodes.body[-1],"output")
        return grid
def execute(code,extra=False,trace=False,experiment=False):
    r=Runner(code,dataset(extra,experiment),trace)
    try:
        return r.run(),r.steps
    except Exception as e:
        line=getattr(e,"lineno",None) or r.line
        reason=str(e)[:190]
        if isinstance(e,SyntaxError):reason="Проверьте скобки, кавычки и отступы. "+e.msg
        elif isinstance(e,KeyError):reason="Нет такого поля или метки. Сверьте ввод и имена после merge. "+reason
        elif "truth value" in reason: reason="Объединяйте маски через & или |. Каждое сравнение заключите в скобки."
        elif "not a one-to-one" in reason or "not unique" in reason:reason="Повторы нарушают правило validate. Проверьте ключи с обеих сторон."
        elif isinstance(e,MemoryError):reason="Сократите размер промежуточной таблицы."
        raise LessonError("Строка "+str(line)+". "+reason) from None
def mismatch(g,w,order):
    if g["cols"]!=w["cols"]:return "Проверьте названия и порядок полей. Нужны "+", ".join(w["cols"])+"."
    def key(row):
        return tuple((type(x).__name__,x) if isinstance(x,(bool,str)) else round(x,7) if isinstance(x,(float,int)) else None for x in row)
    got=[key(r) for r in g["rows"]]
    want=[key(r) for r in w["rows"]]
    if len(got)!=len(want):return f"Ожидалось строк — {len(want)}, получилось {len(got)}. Проверьте маску и повторы."
    if collections.Counter(got)!=collections.Counter(want):return "Значения расходятся с образцом. Проверьте вычисления, пропуски и повторяющиеся строки."
    if order and got!=want:return "Значения верны. Сверьте порядок и дополнительный ключ при равенстве."
    return ""
def handle(job):
    items=json.loads((ROOT/"pandas.json").read_text())
    idx=job["id"]
    task=items[idx] if type(idx)==int and 0<=idx<len(items) else None
    code=job["code"]
    actual,steps=execute(code,trace=job.get("trace",False),experiment=idx==-2)
    out={"grid":actual,"steps":steps,"notes":[]}
    if task and job.get("check"):
        reason=mismatch(actual,task["expected"],task["order"])
        if not reason:
            try:
                other,_=execute(code,True)
                answer,_=execute(task["solution"],True)
                if mismatch(other,answer,task["order"]):reason="На втором наборе ответ отличается. Проверьте повторы, равные значения и границы."
            except LessonError:reason="На втором наборе код не выполнился. Избегайте привязки к номерам строк."
        out.update(ok=not reason,feedback=reason)
    return out
