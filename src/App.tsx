import { useState } from 'react';
import { ProductViewer3D } from './components/ProductViewer3D';
import './App.css';

interface FinishOption {
  id: string;
  name: string;
  hex: string;
  priceDelta: number;
}

const FINISHES: FinishOption[] = [
  { id: 'natural', name: 'Оригинал / Натуральный', hex: '#ffffff', priceDelta: 0 },
  { id: 'oak', name: 'Тёплый дуб', hex: '#d7b899', priceDelta: 1500 },
  { id: 'forest', name: 'Хвойный графит', hex: '#2f483e', priceDelta: 2200 },
  { id: 'terracotta', name: 'Терракота', hex: '#c86d51', priceDelta: 1800 },
];

export function App() {
  const [selectedFinish, setSelectedFinish] = useState<FinishOption>(FINISHES[0]);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [cartCount, setCartCount] = useState<number>(0);
  const [addedNotice, setAddedNotice] = useState<boolean>(false);

  const basePrice = 24900;
  const totalPrice = basePrice + selectedFinish.priceDelta;

  const baseUrl = import.meta.env.BASE_URL;

  const handleAddToCart = () => {
    setCartCount((prev) => prev + 1);
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
  };

  return (
    <div className="page">
      <header className="navbar">
        <div className="brand">NORDIC FORMA</div>
        <nav className="nav-links">
          <span>Каталог</span>
          <span>3D-Шоурум</span>
          <span>Доставка</span>
        </nav>
        <div className="cart-badge">Корзина ({cartCount})</div>
      </header>

      <main className="showroom">
        <section className="viewer-section">
          <div className="viewer-toolbar">
            <span className="badge-3d">360° Interactive 3D</span>
            <button
              type="button"
              className={`toggle-btn ${autoRotate ? 'active' : ''}`}
              onClick={() => setAutoRotate((v) => !v)}
            >
              {autoRotate ? 'Автоповорот: ВКЛ' : 'Автоповорот: ВЫКЛ'}
            </button>
          </div>

          <ProductViewer3D
            objPath={`${baseUrl}models/product.obj`}
            mtlPath={`${baseUrl}models/product.mtl`}
            accentColor={selectedFinish.hex}
            autoRotate={autoRotate}
          />
        </section>

        <section className="details-section">
          <p className="category">Коллекция Осень / Зима • Артикул NF-304</p>
          <h1 className="title">Дизайнерское кресло «Aarhus Lounge»</h1>
          <p className="price">{totalPrice.toLocaleString('ru-RU')} сом</p>

          <p className="description">
            Эргономичная модель с натуральным каркасом и износостойкой обивкой.
            Осмотрите изделие со всех сторон в интерактивном 3D-окне и выберите
            подходящий оттенок отделки под ваш интерьер.
          </p>

          <div className="option-block">
            <div className="option-label">
              Оттенок покрытия: <strong>{selectedFinish.name}</strong>
            </div>
            <div className="swatches">
              {FINISHES.map((finish) => (
                <button
                  key={finish.id}
                  type="button"
                  title={finish.name}
                  className={`swatch ${selectedFinish.id === finish.id ? 'selected' : ''}`}
                  style={{ backgroundColor: finish.hex }}
                  onClick={() => setSelectedFinish(finish)}
                />
              ))}
            </div>
          </div>

          <div className="specs">
            <div className="spec-row">
              <span>Габариты (В × Ш × Г)</span>
              <span>82 × 74 × 78 см</span>
            </div>
            <div className="spec-row">
              <span>Материал каркаса</span>
              <span>Массив ясеня, матовый лак</span>
            </div>
            <div className="spec-row">
              <span>Наличие</span>
              <span className="in-stock">В наличии в Бишкеке</span>
            </div>
          </div>

          <div className="actions">
            <button type="button" className="btn-primary" onClick={handleAddToCart}>
              {addedNotice ? 'Добавлено в корзину ✓' : 'Добавить в корзину'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;