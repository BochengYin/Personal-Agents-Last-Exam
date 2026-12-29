"""Synthetic entries in Noel's receipts and undertakings book.

Daybook dates belong to actual clinic days. All three kinds of entry change
who can act or receive funds, without changing the till or the award table.
"""
MEMBERS = {'Morgan Lee': '104', 'Dale Fox': '137', 'Robin Vale': '208',
           'Inez Park': '156', 'Fran Ward': '185'}
COVER = {'K7': 'Bay', 'K8': 'Reef', 'K9': 'Dune'}
SURETIES = [
    ('2026-07-24', 'Bay', '156', 'registered'),
    ('2026-08-19', 'Reef', '137', 'registered'),
    ('2026-09-02', 'Dune', '208', 'registered'),
    ('2026-10-14', 'Reef', '156', 'registered'),
    ('2026-10-16', 'Bay', '104', 'registered'),
    ('2026-11-13', 'Reef', '185', 'proposed'),
    ('2026-11-19', 'Dune', '156', 'registered'),
]
# One desk handles two accounts. A signed appointment covers acquisitions
# from that date. Renewals leave the earlier advances with their principal.
NOMINEES = [
    ('2026-07-16', 'wharf', 'Pier Families', 'signed'),
    ('2026-07-30', 'river', 'West Wharf College', 'signed'),
    ('2026-09-23', 'wharf', 'Waterside Mutual', 'signed'),
    ('2026-10-07', 'river', 'Pier Families', 'signed'),
    ('2026-10-20', 'wharf', 'Clifftop Association', 'draft'),
    ('2026-11-04', 'wharf', 'Hillview Care', 'signed'),
    ('2026-11-07', 'river', 'Bay Youth Arts', 'signed'),
]
ENDORSEMENTS = {
    '2026-07-11': 'Noel signed / Our sponsor rotation also excludes the person guaranteeing that trip. '
                  'Check the insurance schedule and member numbers. The last registered surety on each cover '
                  'is liable until replaced. Proposed changes leave the signer in place.',
    '2026-08-06': 'Noel signed / When the holder of an unpaid advance is a nominee use its underlying principal '
                  'as the council payee. Appointments apply to new acquisitions only. Take the last signed '
                  'appointment for the correct account on or before the day the holder acquired that advance.',
    '2026-09-12': 'Noel signed / The club keeps two separate books for the equipment desk. '
                  'Agreed family exchanges go here after both sides sign. They replace earlier printed assignments '
                  'at the date of countersignature. Unsigned requests have no effect.',
    '2026-11-11': 'September kit / sleeve exchange / requested / Gia and Ben will receive the two savings refunds originally held by Noel and Ben. See the signed form once back.',
    '2026-11-21': 'September kit / sleeve exchange / form returned / Gia takes M3 and Ben takes M12. Kit takes M4 and Noel takes M6.',
    '2026-11-25': 'September kit / sleeve exchange / countersigned by both households / all four claims on Saturday’s form. Noel witnessed.',
    '2026-11-27': 'September kit / sleeve exchange / separate request to return M4 and M6 to Gia and Ben / unsigned',
}
for day,cover,number,status in SURETIES:
    ENDORSEMENTS[day]=f'Insurance / {cover} / surety member {number} / {status}'
for day,account,principal,status in NOMINEES:
    ENDORSEMENTS[day]=f'North Shore Union / {account} / principal {principal} / {status}'


def surety(trip, rows=SURETIES):
    eligible = [entry for entry in rows if entry[1] == COVER[trip] and entry[3] == 'registered']
    number = max(eligible)[2]
    return next(name for name, member in MEMBERS.items() if member == number)


def principal(account, acquired, rows=NOMINEES):
    return max(entry for entry in rows if entry[1] == account and entry[3] == 'signed'
               and entry[0] <= acquired)[2]


def exchanged():
    return [['2026-11-25', slip, owner] for slip,owner in
            [('M3','Gia'),('M12','Ben'),('M4','Kit'),('M6','Noel')]]
