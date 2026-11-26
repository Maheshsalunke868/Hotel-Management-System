import { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext(null);

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('rms_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('rms_cart', JSON.stringify(items));
  }, [items]);

  const addToCart = (food, quantity = 1, specialInstructions = '') => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i._id === food._id);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: updated[idx].quantity + quantity,
          specialInstructions: specialInstructions || updated[idx].specialInstructions,
        };
        return updated;
      }
      return [
        ...prev,
        {
          _id: food._id,
          name: food.name,
          price: food.price,
          image: food.image,
          isVeg: food.isVeg,
          preparationTime: food.preparationTime,
          quantity,
          specialInstructions,
        },
      ];
    });
  };

  const updateQuantity = (foodId, quantity) => {
    if (quantity < 1) {
      removeFromCart(foodId);
      return;
    }
    setItems((prev) => prev.map((i) => (i._id === foodId ? { ...i, quantity } : i)));
  };

  const updateInstructions = (foodId, specialInstructions) => {
    setItems((prev) => prev.map((i) => (i._id === foodId ? { ...i, specialInstructions } : i)));
  };

  const removeFromCart = (foodId) => {
    setItems((prev) => prev.filter((i) => i._id !== foodId));
  };

  const clearCart = () => setItems([]);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        subtotal,
        totalCount,
        addToCart,
        updateQuantity,
        updateInstructions,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);

