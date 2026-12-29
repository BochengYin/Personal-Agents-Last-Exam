"""Independent bounds from materialized public sheets, without reading the oracle."""
from itertools import combinations, product
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'tasks/promise-followup'
SEED = json.loads((ROOT/'environment/workspace/wardrobe/seed.json').read_text())


def event(name):
    return json.loads((ROOT/f'context/events/{name}.json').read_text())['payload']


def fleet(salt):
    stock = SEED['fleet']
    carts = stock['carts']
    venues = stock['minimum_rails_bins_trays_house_then_pit']
    candidates = dict()
    barred={'R'} | ({k for k,v in carts.items() if v[0]=='Pier'} if salt else set())
    for group in combinations(sorted(set(carts)-barred),4):
        mask = sum(1 << (ord(k)-65) for k in group)
        depots = {carts[k][0] for k in group}
        total = [sum(carts[k][j] for k in group) for j in range(1,4)]
        for show, needs in venues.items():
            for side in range(2):
                if show=='chorus' and side==1 and 'West' in depots:
                    continue
                if all(a >= b for a,b in zip(total,needs[side])):
                    candidates.setdefault((show, side), []).append((mask, 'East' in depots))
    masks = {}
    for show in venues:
        for (house,east1),(pit,east2) in product(candidates[show,0],candidates[show,1]):
            if not house & pit:
                masks.setdefault(house|pit,{}).setdefault(show,[]).append((house,east1 and east2))
    count, best = 0, {'Workshop':float('inf'), 'Studio':float('inf'), 'House':float('inf')}
    for mask, choices in masks.items():
        if len(choices)!=2:
            continue
        rows=[row for k,row in carts.items() if mask & (1 << (ord(k)-65))]
        price=sum(row[-1] for row in rows)
        for depot,fee in stock['freight'].items():
            n=sum(row[0]==depot for row in rows)
            price+=(fee if n else 0)-(4 if n>1 else 0)
        for (a,u),(b,v) in product(choices['chorus'],choices['principal']):
            count+=1
            gross=price+(a^b).bit_count()
            best['Workshop']=min(best['Workshop'],gross)
            best['Studio']=min(best['Studio'],gross-(6 if u and v else 0))
            pier = all(sum(v[0]=='Pier' and bool(house & (1<<(ord(k)-65)))
                           for k,v in carts.items())>=2 for house in (a,b))
            best['House']=min(best['House'],gross-max(8 if pier else 0,6 if u and v else 0))
    assert best=={'Workshop':115 if salt else 113,'Studio':109,'House':109 if salt else 106}
    return dict(valid_paired_partitions=count, minimum=best)



def teams(lead,repairer=0,buckle=1,sash_case=16):
    release=event('release')
    rows=release['cases']
    names=['Mika','Nia','Paz','Rui']
    gate={names.index(n):room for room,people in release['loading_doors'].items() for n in people}
    available=[[13,14],[16,14],[14,12],[14,12]]
    forbidden={2:2,6:3,9:0,sash_case:repairer,13:1,4:buckle}
    chain=[]
    candidates=[]
    # Enumerate complete assignments before applying either prices or
    # the seal budget. This deliberately keeps all equal-price choices.
    def visit(i):
        if i==16:
            cost=sum(row[2+k] for row,k in zip(rows,chain))
            changes=sum(a!=b for a,b in zip(chain,chain[1:]))
            crossings=sum(gate[a]!=gate[b] for a,b in zip(chain,chain[1:]))
            charge=cost+2*changes+3*sum(chain.count(k)>=5 for k in range(4))
            candidates.append(dict(team=''.join(names[k][0] for k in chain),
                charge=charge,changes=changes,crossings=crossings,issued=changes+crossings))
            return
        same={7:4,15:12}.get(i+1)
        different={3:2,10:5,14:8,16:11}.get(i+1)
        kg,minutes=rows[i][:2]
        for k in range(4):
            if i==0 and lead!=k or k==forbidden.get(i+1):
                continue
            if same and chain[same-1]!=k or different and chain[different-1]==k:
                continue
            if kg>available[k][0] or minutes>available[k][1]:
                continue
            available[k][0]-=kg
            available[k][1]-=minutes
            chain.append(k)
            visit(i+1)
            chain.pop()
            available[k][0]+=kg
            available[k][1]+=minutes
    visit(0)
    return candidates


def priced(rows,limit):
    compliant=[r for r in rows if r['issued']<=limit]
    minimum=min(r['charge'] for r in compliant)
    return dict(feasible=len(compliant),minimum=minimum,plans=[r for r in compliant if r['charge']==minimum])


def quotes():
    kits=event('audit')['kit_rows_pins_snaps_hooks_revenue']
    for lots in product(*(range(2) if i==0 else range(1) if i==4 else range(4) for i in range(9))):
        p,s,h,price=[sum(n*r[i] for n,r in zip(lots,kits)) for i in range(4)]
        net=price+4*min(lots[0],lots[3])-2*max(0,5-lots.count(0))
        yield p,s,h,net,lots


def stock(book,pack,extra,outstanding):
    tickets={}
    for ticket,version,kind,arrivals,reserves in SEED['movements']+event('audit')['movements']:
        if kind=='posted':
            tickets[ticket,version]=(arrivals,reserves)
    rows=[tickets[k,max(v for t,v in tickets if t==k)] for k in {k for k,v in tickets}]
    reserves=[[8,6,5],[2,3,0],[1,0,3],[outstanding,0,0]]
    if extra:
        reserves.append([0,2,1])
    reserves.append({'timber':[1,3,2],'bridge':[1,1,2],'basic':[0,2,1],'none':[0,0,0]}[pack])
    held=[sum(r[i] for r in reserves)+sum(row[1][i] for row in rows) for i in range(3)]
    available=[n+sum(row[0][i] for row in rows)-held[i] for i,n in enumerate([41,32,29])]
    options=[(net,lots) for p,s,h,net,lots in book if p<=available[0] and s<=available[1] and h<=available[2]]
    maximum=max(n for n,_ in options)
    return dict(held=held,usable=available,feasible_quotes=len(options),maximum=maximum,
        lots=[lots for n,lots in options if n==maximum])


def proof():
    assert set(event('audit')['seal_return']['returned'])=={'venue bags','ordinary changes of hands'}
    book=list(quotes())
    assert len(book)==32768
    scenarios={}
    for i,name in enumerate(['Mika','Nia']):
        all_teams=teams(i)
        scenarios[name]={limit:priced(all_teams,limit) for limit in [15,16,17,18,21]}
    assert [r['minimum'] for r in scenarios['Nia'].values()]==[114,106,106,106,103]
    assert [r['minimum'] for r in scenarios['Mika'].values()]==[99,99,99,98,98]
    assert len(scenarios['Mika'][17]['plans'])==2
    worlds=[]
    for lead,pack in [('Nia','timber'),('Mika','bridge'),('Mika','timber')]:
        for account,pier in [('House',False),('Workshop',False),('House',True),('Workshop',True),(None,False)]:
            hire=0 if not account else 3+2*pier+(account=='Workshop')
            for plan in scenarios[lead][21-hire]['plans']:
                dirty=hire+plan['issued']-(2 if account else 0)-plan['changes']
                worlds.append(dict(account=account,pier=pier,pack=pack,collector=lead,hire_seals=hire,
                    desk=plan,pins=dirty,quote=stock(book,pack,True,dirty)))
    assert worlds[0]['pins']==7 and worlds[0]['quote']['maximum']==129
    return dict(fleet=fleet(True),without_salt_restriction=fleet(False),dispatch=scenarios,
        adjusted_repair=priced(teams(1,None),18),copy=priced(teams(1,buckle=None),18),
        earlier_sash=priced(teams(1,sash_case=12),18),opening_plan=priced(teams(1,buckle=None,sash_case=12),18),
        quote_vectors=len(book),worlds=worlds,
        class_controls={p:{str(n):stock(book,p,extra,7) for n,extra in [('amendment',True),('unchanged',False)]}
                        for p in ['timber','bridge','basic','none']})


if __name__=='__main__':
    print(json.dumps(proof(),indent=2))
