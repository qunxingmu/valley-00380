"""Reprice UI observations with stdlib only. Execute from any working directory."""
from datetime import date, timedelta
from pathlib import Path
import argparse
import copy
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
BASE = dict(room='pine', start='2027-07-30', end='2027-08-02', rooms=1, guests=2,
            queued='', applied=[], phase='editing')
TWIN = dict(room='ridge', rooms=2, guests=3)
CASES = {
    'baseline': {}, 'two': dict(rooms=2), 'partial': dict(end=None), 'four': dict(end='2027-08-03'),
    'capacity': dict(guests=3), 'family': dict(room='loft', guests=3), 'twin': TWIN,
    'receipt': dict(TWIN, phase='booked'), 'editAgain': dict(room='ridge', guests=3),
    'pending': dict(queued='last'), 'sold': dict(applied=['last'], phase='changed'),
    'rescue': dict(applied=['last'], room='loft', phase='booked'),
    'repriced': dict(applied=['adjust'], phase='changed'),
    'repricedOK': dict(applied=['adjust'], phase='booked'),
    'noConsume': dict(queued='extra', rooms=2),
    'restock': dict(applied=['extra'], phase='changed'), 'twoNow': dict(applied=['extra'], rooms=2),
    'empty': dict(start=None, end=None), 'keys': {},
    'edge': dict(start='2027-09-30',end='2027-10-01'),
    'restart': dict(start='2027-06-04', end=None), 'drag': {}, 'west': {},
    'newData': {}, 'newTwo': dict(rooms=2), 'elsewhere': dict(room='ridge', phase='changed', applied=['last']),
}
RULE = dict(room='R01', start='R02', end='R02', rooms='R03', guests='R03', lines='R06',
            total='R03', min='R03', blocked='R04', over='R04', canBook='R04', phase='R05',
            queued='R07', applied='R07', version='R07', screen='R10')


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def price(cents):
    if cents is None:
        return '—'
    yuan, fen = divmod(cents, 100)
    return f'¥{yuan:,}' + (f'.{fen:02}' if fen else '')


def expected(case):
    p = dict(BASE, **CASES[case])
    stock = read(ROOT / 'input/nights.json')
    types = {r['id']:r['capacity'] for r in read(ROOT / 'input/rooms.json')}
    events = {e['id']:e for e in read(ROOT / 'input/events.json')}
    if case in ('newData', 'newTwo'):
        stock['pine']['2027-07-31'] = [47725, 4]
    for eid in p['applied']:
        event = events[eid]
        entry = stock[event['room']][event['date']]
        entry[:] = [event.get('cents',entry[0]),event.get('left',entry[1])]
    journey = []
    if p['start'] and p['end']:
        arrive = date.fromisoformat(p['start'])
        depart = date.fromisoformat(p['end'])
        for n in range((depart-arrive).days):
            night = (arrive + timedelta(days=n)).isoformat()
            rate, left = stock[p['room']][night]
            journey.append(dict(date=night, cents=rate, left=left, amount=p['rooms']*rate))
    limit = min((n['left'] for n in journey), default=None)
    total = sum(n['amount'] for n in journey) if journey else None
    blocked = [n['date'] for n in journey if p['rooms']>n['left']]
    over = p['guests'] > types[p['room']] * p['rooms']
    available = bool(journey) and not (blocked or over)
    view = dict(total=price(total), confirmDisabled=not available or p['phase']=='booked',
                receipt=p['phase']=='booked', nights=[[n['date'],price(n['amount'])] for n in journey])
    return dict(p, version=read(ROOT/'input/calendar.json')['version']+len(p['applied']),
                min=limit, total=total, blocked=blocked, over=over, lines=journey,
                canBook=available, screen=view)


def verify(name, actual):
    wanted = expected(name)
    errors = []

    def compare(rule, field, exp, got):
        if type(exp) != type(got) or exp != got:
            errors.append(f'{rule} {name}.{field} expected={exp!r} actual={got!r}')

    def descend(rule, field, exp, got):
        if isinstance(exp,dict) and isinstance(got,dict):
            for key,val in exp.items():
                descend(rule, field+'.'+key, val, got.get(key,'<missing>'))
        elif isinstance(exp,list) and isinstance(got,list):
            compare(rule,field+'.length',len(exp),len(got))
            for i,(a,b) in enumerate(zip(exp,got)):
                descend(rule, f'{field}[{i}]',a,b)
        else:
            compare(rule,field,exp,got)
    if not isinstance(actual,dict):
        return [f'R10 {name} expected=JSON object actual={actual!r}']
    for key, val in wanted.items():
        descend(RULE[key], key, val, actual.get(key,'<missing>'))
    screen = actual.get('screen')
    message = screen.get('notice') if isinstance(screen,dict) else None
    if not isinstance(message,str):
        errors.append(f'R10 {name}.notice expected=string actual={message!r}')
    else:
        for token, required in [('房态已更新',wanted['phase']=='changed'),('最多住',wanted['over']),
                                ('请调',bool(wanted['blocked'] and not wanted['min'])),('请减少间数',bool(wanted['blocked'] and wanted['min']))]:
            compare('R07' if token=='房态已更新' else 'R04','notice contains '+token,required,token in message)
    return errors


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--actual',type=Path,default=ROOT/'rubric/evidence/actual.json')
    parser.add_argument('--case',choices=CASES,help='Read one saved download instead of a collection')
    parser.add_argument('--negative',action='store_true',help='Inject a one-cent error into baseline')
    a = parser.parse_args()
    try:
        raw = read(a.actual)
        if a.negative:
            raw=copy.deepcopy(raw)
            raw['baseline']['total']+=1
        payload = {a.case:raw} if a.case else raw
        selected = [a.case] if a.case else CASES
        errors = []
        if not isinstance(payload,dict):
            print('R10 expected=case map actual='+type(payload).__name__)
            return 1
        for name in selected:
            result = verify(name, payload.get(name))
            if result:
                errors.extend(result)
            else:
                exp=expected(name)
                print(f"PASS {name} nights={len(exp['lines'])} total={exp['total']} min={exp['min']} canBook={exp['canBook']} phase={exp['phase']}")
        for error in errors:
            print('FAIL',error)
        print(f"{'FAIL' if errors else 'PASS'} cases={len(selected)} mismatches={len(errors)}")
        return int(bool(errors))
    except (OSError,ValueError,TypeError,KeyError) as e:
        print('FAIL R10 expected=readable input and state files actual='+str(e))
        return 1


if __name__=='__main__':
    sys.exit(main())
