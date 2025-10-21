# Database Schema

## Overview

The trade simulator uses PostgreSQL with Prisma ORM. The schema is designed to support:
- Multiple simulation runs with different parameters
- Historical tracking of portfolio states
- Efficient querying of performance metrics
- Market data caching to reduce API calls

## Tables

### Simulation

Represents a complete simulation run with parameters and metadata.

**Key Fields:**
- `initialCapital`: Starting portfolio value
- `startDate`/`endDate`: Simulation time period
- `transactionFee`: Fixed fee per trade (e.g., 29 NOK)
- `transactionFeePercent`: Percentage fee (e.g., 0.15%)
- `riskFreeRate`: For Sharpe ratio calculation

### Trade

Individual buy or sell transactions within a simulation.

**Key Fields:**
- `symbol`: Stock ticker
- `type`: BUY or SELL
- `quantity`: Number of shares
- `price`: Execution price per share
- `timestamp`: When the trade occurred
- `fees`: Transaction costs
- `totalCost`: Total amount paid/received
- `realizedPnl`: Profit/loss for sell trades

### SimulationSnapshot

Portfolio state at specific points in time (typically daily).

**Key Fields:**
- `timestamp`: Snapshot date/time
- `cashBalance`: Available cash
- `portfolioValue`: Total value (cash + positions)
- `positions`: JSON array of current holdings
- `dailyReturn`: Return since previous snapshot

**Positions JSON Structure:**
```json
[
  {
    "symbol": "AAPL",
    "quantity": 100,
    "averageCost": 150.00,
    "currentPrice": 160.00,
    "marketValue": 16000.00,
    "unrealizedPnl": 1000.00
  }
]
```

### PerformanceMetrics

Aggregate statistics calculated after simulation completes.

**Metrics:**
- Returns: total return, annualized return (CAGR)
- Risk: volatility, Sharpe ratio
- Drawdown: maximum drawdown percentage and duration
- Trade stats: win rate, avg win/loss
- Final values: ending portfolio value, total fees

### MarketData

Cache for historical price data fetched from APIs.

**Key Fields:**
- `symbol`: Stock ticker
- `date`: Trading date
- `open/high/low/close`: OHLC prices
- `volume`: Trading volume
- `source`: Data source (e.g., "nordnet")

## Indexes

Optimized for common queries:
- Simulation lookups by date range
- Trade filtering by symbol and timestamp
- Snapshot time-series queries
- Performance metrics ranking

## Setup

### Initial Migration

```bash
pnpm db:migrate
```

### Generate Prisma Client

```bash
pnpm db:generate
```

### View Data

```bash
pnpm db:studio
```

## Docker Compose (Optional)

See `docker-compose.yml` for local PostgreSQL setup.
