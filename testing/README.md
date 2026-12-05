# Synthetic sample hiring data

The files in this folder contain fictional demonstration data only. They are not real people, contact details, or employment histories.

- `jobs/01-*.md` through `jobs/05-*.md` use the same fields as the application's job form: role title, description, required skills, minimum experience, education, location, and employment type.
- `sample_applicants.csv` and `sample_applicants.xlsx` each contain 1,000 fictional applicant records: 200 records assigned to each of the five job titles. Each record includes contact, education, skill, language, work-history, certification, project, availability, social-link, and resume-summary fields accepted by the applicant normalizer.
- The workbook's `Jobs` tab is a compact index of the five roles; full descriptions are in `jobs/`.
- `node testing/generate-sample-data.mjs` regenerates the CSV and workbook.

Import applicants from the Applicants page using the CSV or Excel upload flow. Create the five jobs using the Jobs page and the corresponding markdown descriptions. The import files are sample fixtures and are not automatically inserted into the live database.
