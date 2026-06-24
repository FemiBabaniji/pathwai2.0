# Compliance Pack

This folder is the v1 operational compliance pack for CoArray.

It is meant to answer the basic questions a security or privacy review will ask first:

- what data we collect
- where it lives
- how it is classified
- how long it stays
- which vendors touch it
- who reviews privileged access
- where evidence is stored
- what happens during an incident

This pack is intentionally simple. It is not legal advice and it is not a certification statement.

## Files

- [DATA_INVENTORY.md](./DATA_INVENTORY.md): high-level register of major data domains, storage locations, data classes, and internal users.
- [RETENTION_SCHEDULE.md](./RETENTION_SCHEDULE.md): v1 retention and deletion schedule by data type.
- [SUBPROCESSOR_REGISTER.md](./SUBPROCESSOR_REGISTER.md): current vendor and subprocessor list based on repo-visible integrations.
- [ACCESS_REVIEW_PROCESS.md](./ACCESS_REVIEW_PROCESS.md): quarterly review process for admins, operators, and production systems.
- [BACKUP_AND_RESTORE_EXPECTATIONS.md](./BACKUP_AND_RESTORE_EXPECTATIONS.md): backup owners, backup frequency expectations, restore targets, and known gaps.
- [evidence/README.md](./evidence/README.md): canonical evidence home and naming rules.
- [evidence/EVIDENCE_REGISTER.md](./evidence/EVIDENCE_REGISTER.md): starter evidence log for quarterly reviews and control proofs.

## Runbooks

- [../runbooks/INCIDENT_RESPONSE.md](../runbooks/INCIDENT_RESPONSE.md): security and privacy incident response runbook.
- [../runbooks/DISASTER_RECOVERY.md](../runbooks/DISASTER_RECOVERY.md): database loss and restore runbook.
- [../runbooks/ddos.md](../runbooks/ddos.md): network and DDoS response runbook.

## Maintenance Rules

- Review this folder at least once per quarter.
- Update the data inventory whenever a new vendor, storage bucket, connector, or sensitive field family is introduced.
- Update the subprocessor register before enabling a new external service in production.
- Treat any row marked `TBD` as an explicit follow-up item, not as an approved state.
