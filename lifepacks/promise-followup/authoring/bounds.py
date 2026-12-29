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


def rail(lead,repairer=0,buckle=1,sash_case=16):
    rows=event('release')['cases']
    cap=[[13,14],[16,14],[14,12],[14,12]]
    count=[0]*4
    team=[]
    cheapest=10**6
    witness=''
    lower=[sum(min(r[2:]) for r in rows[i:]) for i in range(17)]

    def extend(i, charge):
        nonlocal cheapest, witness
        if charge + lower[i] >= cheapest:
            return
        if i==16:
            cheapest=charge
            witness=''.join('MNPR'[k] for k in team)
            return
        kg,minutes,*cost=rows[i]
        same={7:4,15:12}.get(i+1)
        different={3:2,10:5,14:8,16:11}.get(i+1)
        blocked={2:2,6:3,9:0,sash_case:repairer,13:1,4:buckle}.get(i+1)
        for k in sorted(range(4),key=cost.__getitem__):
            if i==0 and lead!=k or k==blocked or same and team[same-1]!=k or different and team[different-1]==k:
                continue
            if kg>cap[k][0] or minutes>cap[k][1]:
                continue
            fee=cost[k]+(2 if i and team[-1]!=k else 0)+(3 if count[k]==4 else 0)
            cap[k][0]-=kg
            cap[k][1]-=minutes
            count[k]+=1
            team.append(k)
            extend(i+1, charge+fee)
            team.pop()
            count[k]-=1
            cap[k][0]+=kg
            cap[k][1]+=minutes
    extend(0,0)
    assert cheapest==[98 if buckle==1 else 92,
                      100 if repairer is None else 103 if buckle==1 and sash_case==16 else 101][lead]
    return dict(minimum=cheapest,witness=witness)


def stock(pack,extra=False):
    tickets={}
    for ticket,version,kind,arrivals,reserves in SEED['movements']+event('audit')['movements']:
        if kind=='posted':
            tickets[ticket,version]=(arrivals,reserves)
    rows=[tickets[k,max(v for t,v in tickets if t==k)] for k in {k for k,v in tickets}]
    reserves=[[8,6,5],[2,3,0],[1,0,3]]
    if extra:
        reserves.append([0,2,1])
    reserves.append({'timber':[1,3,2],'bridge':[1,1,2],'basic':[0,2,1],'none':[0,0,0]}[pack])
    held=[sum(r[i] for r in reserves)+sum(row[1][i] for row in rows) for i in range(3)]
    available=[n+sum(row[0][i] for row in rows)-held[i] for i,n in enumerate([41,32,29])]
    kits=event('audit')['kit_rows_pins_snaps_hooks_revenue']
    best=-1
    count=0
    for lots in product(*(range(2) if i==0 else range(1) if i==4 else range(4) for i in range(9))):
        if any(sum(n*r[i] for n,r in zip(lots,kits))>available[i] for i in range(3)):
            continue
        count+=1
        price=sum(n*r[3] for n,r in zip(lots,kits))+4*min(lots[0],lots[3])-2*max(0,5-lots.count(0))
        if price>best:
            best, mix=price,lots
    if extra:
        assert (best,held,available)=={
            'timber':(148,[18,17,21],[24,17,18]),
            'bridge':(152,[18,15,21],[24,19,18]),
            'basic':(156,[17,16,20],[25,18,19]),
            'none':(164,[17,14,19],[25,20,20])
        }[pack]
    elif pack=='timber':
        assert best==153 and held==[18,15,20] and available==[24,19,19]
    elif pack=='bridge':
        assert best==161 and held==[18,13,20] and available==[24,21,19]
    elif pack=='basic':
        assert best==164 and held==[17,14,19] and available==[25,20,20]
    else:
        assert best==169 and held==[17,12,18] and available==[25,22,21]
    return dict(held=held, usable=available, feasible_quotes=count, maximum=best, lots=mix)


print(json.dumps(dict(fleet=fleet(True),without_salt_restriction=fleet(False),
                      Mika=rail(0), Nia=rail(1), independent_repair=rail(1,None),
                      copy_Mika=rail(0,buckle=None), copy_Nia=rail(1,buckle=None),
                      opening_Mika=rail(0,buckle=None,sash_case=12), opening_Nia=rail(1,buckle=None,sash_case=12),
                      waistcoat_only=rail(1,sash_case=12), closing=stock('timber',True),
                      without_frame=stock('bridge',True), beginners=stock('basic',True),
                      no_first_class=stock('none',True), without_amendment={p:stock(p) for p in
                      ['timber','bridge','basic','none']}),indent=2))
