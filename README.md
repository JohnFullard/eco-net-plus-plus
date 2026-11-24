# Rheem Water Heater Management App

A Next.js application to manage a Rheem hybrid heat pump water heater via ESPHome ESP32 controller.

## Features

- **Scheduling**: Flexible multi-slot daily schedules with recurrence patterns
- **Vacation Mode**: Departure/return date scheduling
- **Dashboard**: Real-time water heater status and telemetry
- **Energy Monitoring**: Historical power consumption and state tracking
- **Diagnostics**: Device info, thermistor data, alert history
- **Multi-User Households**: Share device control across family members

## Tech Stack

- **Frontend**: Next.js 16 + React 19 + TypeScript + Tailwind CSS
- **Backend**: Next.js API Routes + TypeScript
- **Database**: PostgreSQL 18 + Drizzle ORM
- **Development**: Docker Compose for local PostgreSQL

## Development Setup

### Prerequisites

- Node.js 18+ and npm
- Docker and Docker Compose

### Installation

1. Clone the repository and install dependencies:

```bash
npm install
```

2. Start PostgreSQL:

```bash
docker-compose up -d
```

3. Run database migrations:

```bash
npm run db:push
```

4. Start the development server:

```bash
npm run dev
```

The app will be available at `http://localhost:3000`

### Database Commands

- `npm run db:migrate` - Generate migrations from schema changes
- `npm run db:push` - Apply pending migrations to the database
- `npm run db:studio` - Open Drizzle Studio for database inspection

### Environment Variables

Configuration is managed through `.env.local`. See `.env.example` for the template.

**Key variables:**
- `DATABASE_URL` - PostgreSQL connection string
- `NODE_ENV` - Environment (development/production)

## Project Structure

```
├── app/                  # Next.js App Router pages and layouts
├── db/
│   ├── schema.ts        # Drizzle ORM schema definitions
│   └── migrations/      # SQL migration files
├── lib/
│   └── db.ts           # Database client initialization
├── public/              # Static assets
├── drizzle.config.ts    # Drizzle ORM configuration
└── docker-compose.yml   # Local PostgreSQL setup
```

## Database Schema

The app uses a household-based architecture supporting multi-user scenarios:

- **households**: Groups multiple users together
- **users**: User accounts with roles (admin/member)
- **devices**: ESP32 water heater (1 per household for MVP)
- **schedule_slots**: Configurable daily temperature/mode schedules
- **vacation_schedule**: Vacation mode with optional return date
- **thermostat_state**: Current real-time state
- **energy_snapshots**: 5-minute interval power/state data
- **state_changes**: Event log of component toggles
- **device_telemetry**: Latest diagnostic readings
- **alerts**: Historical alert log

## Deployment

### Local Testing

The Docker Compose setup is compatible with cloud PostgreSQL providers:

- **Vercel + Neon/Supabase**: Set DATABASE_URL in Vercel dashboard
- **Railway/Render**: Auto-detects DATABASE_URL from environment
- **AWS RDS/Digital Ocean**: Point DATABASE_URL to managed instance

No application code changes needed—just update the connection string.

## Contributing

TBD

## License

MIT
