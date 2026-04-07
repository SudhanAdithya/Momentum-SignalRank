from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_portfolio import router as portfolio_router
from app.api.routes_signals import router as signals_router
from app.api.routes_stocks import router as stocks_router

app = FastAPI(title="Momentum Trading Automation API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(signals_router)
app.include_router(stocks_router)
app.include_router(portfolio_router)
