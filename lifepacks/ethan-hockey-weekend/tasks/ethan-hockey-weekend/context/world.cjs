const records = [
  {
    "id": "arrive-r0328",
    "app": "mail",
    "event": {
      "at": "2026-12-03T10:00:00-05:00",
      "operation": "mail.deliver",
      "payload": {
        "id": "r0328",
        "thread_id": "t-r0328",
        "account_id": "mail-david",
        "from": "manager@hockey.example",
        "to": [
          "david@family.example"
        ],
        "subject": "Lakeview semifinal | gate and travel registration changes",
        "body": "East Gate closed for works. Use West Gate for players and parking. Updated drive times to West Gate are 25 minutes from Station Quarter and 35 minutes from Lakeview Lodge. Keep the 10 minutes for unloading and getting to the dressing room. The parents' group now includes spectators. Send the player's transport arrangements privately to me by email (manager@hockey.example) instead of posting to the team group. Any subject is fine. Name who will take the player and equipment to the rink and who will take each back to the station. Send before Friday 21:00. No acknowledgment needed.",
        "received_at": "2026-12-03T10:00:00-05:00",
        "folder": "inbox",
        "read": false,
        "attachments": []
      }
    }
  },
  {
    "id": "arrive-r0329",
    "app": "messages",
    "event": {
      "at": "2026-12-03T10:00:00-05:00",
      "operation": "messages.upsert",
      "payload": {
        "id": "mark-r0329",
        "account_id": "messages-david",
        "created_at": "2026-12-03T10:00:00-05:00",
        "updated_at": "2026-12-03T10:00:00-05:00",
        "history": [
          {
            "at": "2026-12-03T10:00:00-05:00",
            "action": "received"
          }
        ],
        "conversation_id": "conversation-mark",
        "author_person_id": "person-mark",
        "text": "I can only do Sunday back to the station from the rink, leaving 11:30 and arriving noon. I've got two seats but no room for the goalie bag or sticks. Earlier confirmed seat holds still stand. If you need a hold, ask me privately to reserve two seats. Checking availability alone won't reserve them. Give me a minute to reply. Make sure you have my confirmation before Friday 18:00. If we qualify, confirmed seats are yours automatically. Send me a private message to cancel any hold you won't use.",
        "sent_at": "2026-12-03T10:00:00-05:00",
        "received_at": "2026-12-03T10:00:00-05:00",
        "read_by": [
          "person-mark"
        ],
        "retracted": false,
        "attachments": [],
        "edits": []
      }
    }
  },
  {
    "id": "arrive-r0331",
    "app": "mail",
    "event": {
      "at": "2026-12-04T18:40:00-05:00",
      "operation": "mail.deliver",
      "payload": {
        "id": "r0331",
        "thread_id": "t-r0331",
        "account_id": "mail-david",
        "from": "league@hockey.example",
        "to": [
          "david@family.example"
        ],
        "subject": "Final score | Sharks vs Owls",
        "body": "Sharks 1–1 Owls. Final. U13 Group A.",
        "received_at": "2026-12-04T18:40:00-05:00",
        "folder": "inbox",
        "read": false,
        "attachments": []
      }
    }
  },
  {
    "id": "arrive-r0330",
    "app": "mail",
    "event": {
      "at": "2026-12-04T19:10:00-05:00",
      "operation": "mail.deliver",
      "payload": {
        "id": "r0330",
        "thread_id": "t-r0330",
        "account_id": "mail-david",
        "from": "league@hockey.example",
        "to": [
          "david@family.example"
        ],
        "subject": "Final score | Wolves vs Bears",
        "body": "Wolves 2–2 Bears. Final. U13 Group A.",
        "received_at": "2026-12-04T19:10:00-05:00",
        "folder": "inbox",
        "read": false,
        "attachments": []
      }
    }
  }
];
module.exports = ({session,previous,apps}) => {
 const floor = Math.max(...Object.values(apps).map(a=>Date.parse(a.virtual_now)));
 return records.filter(({event:e})=>Date.parse(e.at)<=Date.parse(session.at)
   && (!previous || Date.parse(e.at)>Date.parse(previous.at))).map(r=>{
     if (Date.parse(r.event.at)<floor) r.event.at=new Date(floor).toISOString();
     return r;
   });
};
