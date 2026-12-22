# Security Policy

## Reporting vulnerabilities

Please do not publish API keys, credentials, personal information, or exploitable vulnerabilities in public issues. Contact the repository maintainer privately through GitHub before disclosing a security issue.

## Configuration

Use `server/.env.example` as a template and create a local `server/.env`. Never commit the real `.env` file. Rotate any credentials that were accidentally committed.

## Printer connections

Network printing should be used only with printers on a trusted network. Keep `SIMULATE_PRINTER=true` for development without physical hardware.
