from fastapi import FastAPI, Depends, HTTPException
from typing import Annotated
from sqlalchemy import create_engine, Column, Integer, String
from sqlalchemy.orm import declarative_base, sessionmaker, Session
from app import passHash as ph
from pydantic import BaseModel
app = FastAPI()

@app.get("/")
def root():
    return {"message":"działa"}
ph.hashuj("1234")


# 1. Konfiguracja bazy danych (tutaj plik lokalny SQLite)
DATABASE_URL = "sqlite:///./test.db"

# Utworzenie silnika bazy danych (Engine)
# 'check_same_thread' jest wymagane tylko dla SQLite
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

# Utworzenie fabryki sesji
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Klasa bazowa dla modeli ORM
Base = declarative_base()

# 2. Model bazy danych (Tabela)
class Uzytkownik(Base):
    __tablename__ = "Uzytkownik"
    
    id = Column(Integer, primary_key=True, index=True)
    nazwa = Column(String, unique=True, index=True)
    password_hash = Column(String)
    salt = Column(String)
class Wynik(Base):
    __tablename__ = "Wynik"
    id = Column(Integer, primary_key=True, index=True)
    uzytkownik_id = Column(Integer, index=True)
    wynik = Column(Integer, index=True)
    poziom_id = Column(Integer, unique=True,index=True) 

# Automatyczne tworzenie tabel przy starcie aplikacji
Base.metadata.create_all(bind=engine)

# 4. Generator sesji (Dependency Injection)
# Zapewnia otwarcie sesji przed zapytaniem i zamknięcie jej po zakończeniu żądania
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Użycie Annotated (nowoczesny i czytelny styl FastAPI dla zależności)
DbSession = Annotated[Session, Depends(get_db)]
class UserAuth(BaseModel):
    username: str
    password: str
# 5. Punkty końcowe (Endpoints)
@app.post("/api/auth/register")
def create_user(user_data: UserAuth, db: DbSession):
    # Sprawdzenie czy użytkownik istnieje
    db_user = db.query(Uzytkownik).filter(Uzytkownik.nazwa == user_data.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="nazwa zajęta.")
    
    # Tworzenie nowego rekordu
    salt, password_hash = ph.hashuj(user_data.password)
    new_user = Uzytkownik(nazwa=user_data.username, password_hash=password_hash, salt=salt)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/api/auth/login")
def read_user(user_data: UserAuth, db: DbSession):
    user = db.query(Uzytkownik).filter(Uzytkownik.nazwa == user_data.username).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    print(user.salt, user.password_hash, user_data.password, ph.czyPoprawne(user.salt, user.password_hash, user_data.password)) 
    if not ph.czyPoprawne(user.salt, user.password_hash, user_data.password):
            raise HTTPException(status_code=401, detail="Incorrect password")
    return user
class Score(BaseModel):
    user_id: int
    score: int
    level_id: int
@app.post("/api/savescore/")
def dodaj_wynik_jesli_najwiekszy(save_data: Score, db: DbSession):
    # czy wynik jest wiekszy
    if db.query(Wynik).filter(Wynik.uzytkownik_id == save_data.user_id and Wynik.poziom_id == save_data.level_id and Wynik.wynik >= save_data.score).first():
        return None
    #jeśli nie ma większego: usuń i dodaj nowy największy
    wynik_mniejszy = db.query(Wynik).filter(Wynik.uzytkownik_id == save_data.user_id and Wynik.poziom_id == save_data.level_id and Wynik.wynik < save_data.score).first()
    if wynik_mniejszy is not None:
        db.delete(wynik_mniejszy)
        db.commit()
    nowy_wynik = Wynik(uzytkownik_id = save_data.user_id, wynik = save_data.score, poziom_id = save_data.level_id)
    db.add(nowy_wynik)
    db.commit()
    db.refresh(nowy_wynik)
    return nowy_wynik
@app.get("/wynik/getscore")
def read_wynik(uzytkownik_id: int, poziom_id: int, db: DbSession):
    wynik = db.query(Wynik).filter(Wynik.uzytkownik_id == uzytkownik_id and Wynik.poziom_id == poziom_id).first()
    if wynik is None:
        raise HTTPException(status_code=404, detail="Poziom nie ukończony")
    return wynik.wynik

