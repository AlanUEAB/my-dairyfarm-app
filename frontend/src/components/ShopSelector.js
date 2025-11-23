import React from 'react';
import './ShopSelector.css';

export default function ShopSelector({ shops, selectedShopId, onShopChange }) {
  if (!shops || shops.length === 0) return null;

  return (
    <div className="shop-selector">
      <label>Select Shop:</label>
      <div className="shop-cards">
        {shops.map(shop => (
          <div 
            key={shop._id}
            className={`shop-card ${selectedShopId === shop._id ? 'selected' : ''}`}
            onClick={() => onShopChange(shop._id)}
          >
            <h3>{shop.name}</h3>
            <div className="shop-info">
              <p className="location">📍 {shop.location}</p>
              <p className="manager">👤 {shop.managerId?.username || 'Unknown Manager'}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}