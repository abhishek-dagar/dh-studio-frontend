---
title: Connect to MySQL or MariaDB
description: Connect DH Studio to MySQL 8.0+ or MariaDB 10.6+ with a URL or by hand, set up TLS, and fix the sign in and version errors you might meet.
sidebarLabel: MySQL and MariaDB
order: 3
appVersion: 0.5.8
updated: 2026-12-17
screenshot: true
screenshotAlt: DH Studio's new connection form for MySQL on the Connection tab, filled in with the name Shop, host db.example.com, port 3306, user app, a hidden password and the database shop.
---

MySQL and MariaDB each have their own entry in DH Studio, but they share one form and one set of tabs. Everything below applies to both, and [What's different on MariaDB](#whats-different-on-mariadb) covers the few places they part ways.

## Start a connection

1. Open the **New Connection** card. It's the first thing DH Studio shows, and the house icon at the top of the left bar brings it back.
2. Choose **MySQL** or **MariaDB**, then **Next**.
3. Fill in the Connection tab, or paste a URL (below).
4. Choose **Test** to check it, then **Connect**.

**Test** shows `Connection successful.` or the server's error. **Save** adds the connection to your Saved list in the sidebar, and **Connect** connects.

## Fill the form from a URL

If you have a connection string, paste it into **URL** and choose **Fill the form from this URL** (the link button), or press Enter. It takes `mysql://` and `mariadb://` URLs, like `mysql://user:pass@host:3306/db`. Either scheme works on either entry.

The URL fills the host, port, user, password and database. It also reads `ssl-mode`, `ssl-ca`, `ssl-cert` and `ssl-key` from the query string into the TLS/SSL tab, so `?ssl-mode=verify-identity` picks `VERIFY_IDENTITY`. A PostgreSQL or MongoDB URL is refused with a note to go back and pick that database.

## The Connection tab

{screenshot}

| Field | What it does |
| --- | --- |
| Name | What the connection is called in the sidebar. Leave it empty and DH Studio makes one up. |
| Type | **MySQL** or **MariaDB**, the entry you picked. The pencil button takes you back to pick another one. |
| Host | The server's address, `localhost` to start with. The box next to it is the port, `3306` to start with. |
| User | The account you sign in as, `root` to start with. |
| Password | That account's password. The eye button shows it. |
| Remember password | On by default. The password is saved on this computer, encrypted. Turn it off and DH Studio asks for it each time you connect. |
| Database | Optional. Leave it empty to browse every database on the server. |

## The TLS/SSL tab

| Field | What it does |
| --- | --- |
| SSL mode | `DISABLED`, `PREFERRED` (the default), `REQUIRED`, `VERIFY_CA` or `VERIFY_IDENTITY`. |
| CA certificate | Used by `VERIFY_CA` and `VERIFY_IDENTITY`. Only needed for a server with a self signed or private certificate authority. |
| Client certificate | Optional, for mutual TLS. Needs `REQUIRED` or stricter. |
| Client key | The key for the client certificate. Needs `REQUIRED` or stricter. |

For a managed database, `REQUIRED` is usually enough. Use `VERIFY_IDENTITY` when you want DH Studio to check the server's certificate and name too.

## The other tabs

- **Safety**: Read only, an Environment label (None, Production, Staging, Development or your own), and Confirm before writes, which is always on for Production. See [Connect to SQLite](/docs/connect/sqlite/#the-safety-tab) for what each does.
- **SSH Tunnel**: reach a server that's only open to a bastion or jump host. See [Connect through an SSH tunnel](/docs/connect/ssh-tunnel/).
- **Advanced**: pool limits most connections never need. **Max pool** and **Min pool** set how many connections DH Studio keeps open. **Acquire timeout** is the seconds to wait for a pooled connection, **Idle timeout** the seconds before an idle connection closes, and **Max lifetime** the seconds before a connection is recycled.

## Versions and sign in

DH Studio works with **MySQL 8.0 or newer** and **MariaDB 10.6 or newer**. An older server is refused when you connect, with a message naming the version it found, like `This server runs MySQL 5.7.44. DH Studio supports MySQL 8.0 and newer.`

It signs in with the `mysql_native_password` or `caching_sha2_password` plugins. A user set up with another plugin, like MariaDB's `client_ed25519` or a socket only `auth_socket` user, gets an error naming that plugin. Switch the user to one of the two, for example on MySQL:

```sql
ALTER USER 'app'@'%' IDENTIFIED WITH caching_sha2_password BY 'your password';
```

or on MariaDB:

```sql
ALTER USER 'app'@'%' IDENTIFIED VIA mysql_native_password USING PASSWORD('your password');
```

## System databases

The sidebar hides the server's own databases, `mysql`, `sys`, `information_schema` and `performance_schema`, so your data comes first. To see them, open the menu on the server row at the top of the connection's tree and choose **Show system databases**. The row then reads **System shown**, and **Hide system databases** puts things back. DH Studio remembers the choice for each connection.

## Schema changes can't be undone

MySQL and MariaDB can't roll back a change to a table's structure. When you apply a change in the schema designer that touches several tables, DH Studio runs it one table at a time, in order, and stops at the first failure. The tables before the failure stay changed. The **Review schema changes** dialog warns you about this before you apply.

A change to a single table runs as one statement, so it either all lands or none of it does.

## What's different on MariaDB

- **Either entry works.** DH Studio checks which server it reached when it connects, so a MariaDB server picked as **MySQL** (or the other way round) still behaves correctly.
- **The editor speaks MariaDB.** The SQL editor highlights and completes with the MariaDB dialect when the server is MariaDB.
- **Explain Analyze** uses `ANALYZE FORMAT=JSON` on MariaDB and `EXPLAIN ANALYZE` on MySQL, which needs MySQL 8.0.18 or newer. Both run the statement inside a transaction that's rolled back afterwards.
