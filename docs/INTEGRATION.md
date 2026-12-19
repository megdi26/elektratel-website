# Future integration with the Elektratel administration system
Each form e-mail ends with a `--- JSON ---` block, e.g. `{"type":"lead.quote_request","receivedAt":"…","source":"website","fields":{…}}`.
Planned flow (not implemented): Outlook rule files website mails in a folder → the admin system (`elt.ps1`) reads the JSON block → creates a lead/offerte record (`elt lead …`). Mail content stays untrusted input: copy data, never open links.
Later options: Worker writes the record to a private store (Cloudflare D1/R2 with access control) or calls an internal webhook. Not built now: no business benefit yet, and it would add data storage to the privacy statement.
