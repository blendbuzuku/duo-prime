# DUO PRIME

Real estate website for Kosovo. Visitors browse, save and enquire about properties without an account. Only the owner signs in, through the admin panel, to add listings and photos and to answer enquiries.

| Part | Tech |
| --- | --- |
| `backend/` | ASP.NET Core 10 minimal API, EF Core 10, PostgreSQL (Npgsql), JWT admin login |
| `frontend/` | Angular 22 (standalone components, signals, zoneless), Leaflet map |

## Features

**Public site (Albanian / English)**
- Home page with one simple search box, browse by type (apartments, houses, villas, land, offices, shops), quick searches, live stats, featured listings, cities
- Every property type is handled: land shows its size in ari (1 ar = 100 m²) and price per ar, with no rooms
- Search with filters, sorting, and list and map side by side (price pins, "search this area", already-viewed pins)
- Property page: photo gallery, uploaded video player, verified and ownership badges, **fair price check** (price per m² compared with similar listings in the same neighbourhood), monthly mortgage calculator, features, location map
- Contact on every listing: WhatsApp (pre-filled message), call, or ask a question. Hovering WhatsApp or Call shows that the owner answers personally
- Saved homes kept in the visitor's browser, no account needed
- Spam protection: hidden honeypot field and rate limits

**Admin panel (`/admin`)**
- Dashboard with counts and newest enquiries
- Add and edit listings: Albanian and optional English text, price, size, location picked on a map, features, video and 3D tour links
- Photo upload by drag and drop, reorder, choose the cover photo, delete
- Video upload (one per listing): MP4, MOV from iPhones or WebM, up to 500 MB. A YouTube link also works
- Statuses: Draft (hidden), Active, Reserved, Sold, Rented. Lowering a price shows "Price dropped" automatically
- Enquiries inbox: call or WhatsApp the person, mark as done
- Change password

## Run it locally (Windows)

You need the [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0), [Node.js 22.22+ or 24](https://nodejs.org) and PostgreSQL.

### 1. Database

With Docker Desktop:

```powershell
docker compose up -d
```

Or install PostgreSQL and create the user and database:

```sql
CREATE USER duoprime WITH PASSWORD 'duoprime' CREATEDB;
CREATE DATABASE duoprime OWNER duoprime;
```

### 2. API

```powershell
cd backend\DuoPrime.Api
dotnet run --launch-profile http
```

The API starts on http://localhost:5002. On first start it creates the tables, the admin account and about 30 sample listings (development only, see `appsettings.Development.json`).

### 3. Website

```powershell
cd frontend
npm install
npm start
```

Open http://localhost:4200. The admin panel is at http://localhost:4200/admin with **admin@duoprime.local / Admin123!** in development. Change it under *Llogaria* (Account).

## Configuration

Settings live in `backend/DuoPrime.Api/appsettings.json`. For production, set secrets as environment variables (a double underscore `__` means a nested setting) and never commit them:

| Setting | Environment variable | What it is |
| --- | --- | --- |
| `ConnectionStrings:Default` | `ConnectionStrings__Default` | PostgreSQL connection string |
| `Jwt:Key` | `Jwt__Key` | Random secret of at least 32 characters, used to sign admin logins |
| `Admin:Email`, `Admin:Password` | `Admin__Email`, `Admin__Password` | Creates the first admin account if none exists. Remove the password after the first start |
| `Company:Phone`, `Company:WhatsApp`, `Company:Email`, `Company:Address` | `Company__WhatsApp` etc. | Shown on the site. WhatsApp number in international format without `+`, e.g. `38344123456` |
| `Storage:UploadsPath` | `Storage__UploadsPath` | Folder for uploaded photos and videos. Back it up together with the database |
| `Storage:MaxVideoBytes` | `Storage__MaxVideoBytes` | Largest video upload in bytes. Default 524288000 (500 MB). The server allows at most about 520 MB per request |
| `Company:OwnerName` | `Company__OwnerName` | Owner's name shown in "Meet the owner", the About page and on every listing. Photos live in `frontend/public/team/` |
| `Seed:SampleData` | `Seed__SampleData` | `true` adds demo listings to an empty database. Keep `false` in production |
| `Cors:Origins` | `Cors__Origins__0` | Only needed if the website and the API run on different domains |

## E-mail for new enquiries

Every question from the site is saved in the admin panel. It can also be e-mailed to the company inbox (`Company:Email`, now duoprime.shpk@gmail.com). If the visitor leaves an e-mail address, they get a copy of their message (in Albanian or English, at most 3 per address per day; turn off with `Email:SendVisitorCopy: false`).

1. In the Google account of duoprime.shpk@gmail.com, turn on 2-Step Verification, then create an **App password** (Google Account → Security → App passwords).
2. Create `backend/DuoPrime.Api/appsettings.Local.json` (git ignores it, so the password never goes to GitHub):

```json
{
  "Email": {
    "User": "duoprime.shpk@gmail.com",
    "Password": "the 16-letter app password",
    "SiteUrl": "https://your-domain.com"
  }
}
```

3. Restart the API. The log says "Sent e-mail for enquiry …" after each new enquiry. Replies to the e-mail go straight to the visitor when they left an e-mail address.

On a server you can use the environment variables `Email__User`, `Email__Password` and `Email__SiteUrl` instead.

## Deploy

The simplest setup is one server that runs the API and serves the built website:

```powershell
cd frontend
npm run build
# copy frontend\dist\frontend\browser\* into backend\DuoPrime.Api\wwwroot\
cd ..\backend\DuoPrime.Api
dotnet publish -c Release -o publish
```

Run `publish\DuoPrime.Api.exe` (or `dotnet DuoPrime.Api.dll`) behind IIS, Nginx or a cloud app service, with the environment variables above. Database migrations run automatically on start.

Videos can be up to 500 MB, so raise the upload limit in front of the API: in Nginx set `client_max_body_size 520m;`, and in IIS set `maxAllowedContentLength` to `545259520` in `web.config`. Otherwise video uploads fail with "too large".

The map uses free CARTO / OpenStreetMap tiles, which are fine for a small site. For heavy traffic, use a paid tile provider and change the tile URL in `frontend/src/app/shared/listing-map.ts` and `frontend/src/app/admin/location-picker.ts`.

## Database changes

After changing an entity in `backend/DuoPrime.Api/Domain`:

```powershell
cd backend
dotnet tool restore
dotnet ef migrations add NameOfChange --project DuoPrime.Api -o Data/Migrations
```

## Project layout

```
backend/DuoPrime.Api
  Domain/        entities (Property, PropertyImage, Inquiry, AdminUser)
  Data/          DbContext, migrations, first-run seeding
  Endpoints/     public API, admin API, login
  Services/      photo storage, fair price stats, slugs
  Auth/          JWT tokens
frontend/src/app
  pages/         public pages (home, search, property, saved, contact)
  admin/         admin panel
  shared/        property card, map, enquiry form, icons, logo
  core/          API client, auth, translations (SQ/EN), formatting
```
