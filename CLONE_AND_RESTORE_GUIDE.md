# Clone TalentEdge to Another Machine (Including Database Records)

GitHub contains the application code, but not your MySQL records or `.env` secrets. To move the project with its accounts, workspaces, students, batches, assessments, and other database records, transfer a database backup separately.

## 1. Back Up the Database on the Current Machine

Open PowerShell in the project folder and run:

```powershell
npm run db:backup
```

By default, the SQL dump is saved under `backups\`. Note the full path printed when the command finishes. The backup command requires MySQL's `mysqldump` utility.

Copy the `.sql` dump to a private, encrypted transfer location. **Do not commit the backup to GitHub.**

If platform administrator MFA data needs to remain usable, securely preserve the current `PLATFORM_MFA_ENCRYPTION_KEY` from `.env`. Do not put `.env` in GitHub.

## 2. Clone the Project on the New Machine

Install Git, Node.js/npm, and MySQL. Then run:

```powershell
git clone <your-github-repository-url>
cd TalentEdge
npm ci
Copy-Item .env.example .env
notepad .env
```

In `.env`, configure `DB_HOST`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` for MySQL on the new machine. Add any provider credentials the app needs, such as Judge0, Resend, Gemini, or Razorpay.

If you need existing platform MFA data to keep working, use the **same** `PLATFORM_MFA_ENCRYPTION_KEY` as the old machine.

## 3. Create a Database and Restore the Dump

Create an empty database whose name matches `DB_NAME` in `.env`. For example, if the database name is `talentedge`:

```powershell
mysql -h localhost -u root -p -e "CREATE DATABASE talentedge CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

Import the backup, replacing the example path with the SQL dump you transferred:

```powershell
cmd /c 'mysql -h localhost -u root -p talentedge < "C:\path\to\talentedge-backup.sql"'
```

Enter the MySQL password when prompted. Alternatively, use MySQL Workbench's **Data Import** feature to import the self-contained SQL file.

The full dump includes the schema and records. For this restore, **do not run `talentEdge.sql`, the migrations, or the demo seeder afterward**. The dump already contains the database state, and seeding could add demo records.

## 4. Start and Verify the App

From the cloned project folder, run:

```powershell
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) and sign in with existing account emails and passwords. Password hashes are stored in the database and included in the dump. Browser sessions are not transferred, so users will need to sign in again.

## If You Want a Clean Database Instead

Follow the migration sequence in [LOCAL_SETUP.md](LOCAL_SETUP.md) and optionally run `npm run db:seed` for demonstration data.

For backup details, see [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md).
