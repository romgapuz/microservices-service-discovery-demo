import React, { useState, useEffect } from 'react';

function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [user, setUser] = useState(null);
  const [showLogin, setShowLogin] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  useEffect(() => {
    const apiUrl = process.env.NODE_ENV === 'development' ? 'http://localhost:8002' : window.location.origin;
    fetch(`${apiUrl}/api/categories`)
      .then(res => res.json())
      .then(data => setCategories(['All', ...data]))
      .catch(err => console.log('Categories service not available'));
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory !== 'All') params.append('category', selectedCategory);
    if (searchQuery) params.append('search', searchQuery);
    
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const apiUrl = process.env.NODE_ENV === 'development' ? 'http://localhost:8002' : window.location.origin;
    fetch(`${apiUrl}/api/products${queryString}`)
      .then(res => res.json())
      .then(data => setProducts(data))
      .catch(err => console.log('Products service not available'));
  }, [selectedCategory, searchQuery]);

  const addToCart = (product) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      setCart(cart.map(item => 
        item.id === product.id ? {...item, quantity: item.quantity + 1} : item
      ));
    } else {
      setCart([...cart, {...product, quantity: 1}]);
    }
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter(item => item.id !== productId));
  };

  const login = async (email, password) => {
    try {
      const apiUrl = process.env.NODE_ENV === 'development' ? 'http://localhost:8001' : window.location.origin;
      const res = await fetch(`${apiUrl}/api/users/login`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email, password})
      });
      const data = await res.json();
      setUser(data.user_profile);
      setShowLogin(false);
    } catch (err) {
      alert('Login failed');
    }
  };

  const register = async (email, password, firstName, lastName) => {
    try {
      const apiUrl = process.env.NODE_ENV === 'development' ? 'http://localhost:8001' : window.location.origin;
      await fetch(`${apiUrl}/api/users/register`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email, password, first_name: firstName, last_name: lastName})
      });
      await login(email, password);
    } catch (err) {
      alert('Registration failed');
    }
  };

  const checkout = async () => {
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const userId = user ? user.user_id : 'guest-' + Date.now();
    
    try {
      const apiUrl = process.env.NODE_ENV === 'development' ? 'http://localhost:8003' : window.location.origin;
      const response = await fetch(`${apiUrl}/api/orders`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          user_id: userId,
          items: cart.map(item => ({product_id: item.id, quantity: item.quantity, price: item.price})),
          total
        })
      });
      
      if (response.ok) {
        const result = await response.json();
        alert(`Order placed successfully! Order ID: ${result.order_id}\n\nService Connect Demo: ${result.service_communication?.communication_method}`);
        setCart([]);
        setShowCheckout(false);
      } else {
        const error = await response.json();
        alert(`Checkout failed: ${error.detail}`);
      }
    } catch (err) {
      alert(`Checkout failed: ${err.message}`);
    }
  };

  if (showLogin) {
    return <LoginForm onLogin={login} onRegister={register} onClose={() => setShowLogin(false)} />;
  }

  if (showCheckout) {
    return <Checkout cart={cart} onCheckout={checkout} onBack={() => setShowCheckout(false)} />;
  }

  return (
    <div style={{fontFamily: 'Arial, sans-serif', minHeight: '100vh', display: 'flex', flexDirection: 'column'}}>
      <Header user={user} cartCount={cart.length} searchQuery={searchQuery} onSearchChange={setSearchQuery} onLogin={() => setShowLogin(true)} onLogout={() => setUser(null)} onCart={() => setShowCheckout(true)} />
      <Navigation categories={categories} selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} />
      <main style={{flex: 1, paddingBottom: '100px'}}>
        <ProductCatalog products={products} onAddToCart={addToCart} />
      </main>
      {cart.length > 0 && <CartSummary cart={cart} onRemove={removeFromCart} onCheckout={() => setShowCheckout(true)} />}
      <Footer />
    </div>
  );
}

function Header({user, cartCount, searchQuery, onSearchChange, onLogin, onLogout, onCart}) {
  return (
    <header style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', padding: '1rem 2rem', boxShadow: '0 2px 10px rgba(0,0,0,0.1)'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', maxWidth: '1200px', margin: '0 auto'}}>
        <div style={{display: 'flex', alignItems: 'center'}}>
          <h1 style={{margin: 0, fontSize: '1.8rem', fontWeight: 'bold'}}>🛒 TechStore</h1>
        </div>
        <div style={{flex: 1, maxWidth: '400px', margin: '0 2rem'}}>
          <input 
            type="text" 
            placeholder="Search products..." 
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 16px',
              borderRadius: '25px',
              border: '2px solid rgba(255,255,255,0.3)',
              background: 'rgba(255,255,255,0.2)',
              color: 'white',
              fontSize: '0.9rem',
              outline: 'none'
            }}
          />
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
          {user ? (
            <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
              <span style={{fontSize: '0.9rem'}}>👋 Welcome, {user.first_name}</span>
              <button onClick={onLogout} style={{background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer', fontSize: '0.9rem'}}>Logout</button>
            </div>
          ) : (
            <button onClick={onLogin} style={{background: 'rgba(255,255,255,0.2)', color: 'white', border: '1px solid rgba(255,255,255,0.3)', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer', fontSize: '0.9rem'}}>Login</button>
          )}
          <button onClick={onCart} style={{background: '#ff6b6b', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '25px', cursor: 'pointer', fontSize: '0.9rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px'}}>
            🛒 Cart ({cartCount})
          </button>
        </div>
      </div>
    </header>
  );
}

function Navigation({categories, selectedCategory, onCategoryChange}) {
  const categoryIcons = {
    'All': '🏠',
    'Laptops': '💻',
    'Mobile': '📱',
    'Audio': '🎧',
    'Wearables': '⌚',
    'Accessories': '🔌'
  };

  return (
    <nav style={{background: '#f8f9fa', borderBottom: '1px solid #dee2e6', padding: '1rem 2rem'}}>
      <div style={{maxWidth: '1200px', margin: '0 auto'}}>
        <ul style={{listStyle: 'none', margin: 0, padding: 0, display: 'flex', gap: '2rem', flexWrap: 'wrap'}}>
          {categories.map(category => (
            <li key={category}>
              <button 
                onClick={() => onCategoryChange(category)}
                style={{
                  background: 'none',
                  border: 'none',
                  textDecoration: 'none',
                  color: selectedCategory === category ? '#495057' : '#6c757d',
                  fontWeight: '500',
                  padding: '8px 0',
                  borderBottom: selectedCategory === category ? '2px solid #667eea' : '2px solid transparent',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                {categoryIcons[category] || '📦'} {category}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

function Footer() {
  return (
    <footer style={{background: '#343a40', color: 'white', padding: '2rem', marginTop: 'auto'}}>
      <div style={{maxWidth: '1200px', margin: '0 auto'}}>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem', marginBottom: '2rem'}}>
          <div>
            <h3 style={{margin: '0 0 1rem 0', fontSize: '1.2rem'}}>🛒 TechStore</h3>
            <p style={{margin: 0, color: '#adb5bd', lineHeight: '1.6'}}>Your one-stop shop for the latest technology and electronics. Quality products, great prices, fast delivery.</p>
          </div>
          <div>
            <h4 style={{margin: '0 0 1rem 0', fontSize: '1rem'}}>Quick Links</h4>
            <ul style={{listStyle: 'none', margin: 0, padding: 0}}>
              <li style={{marginBottom: '8px'}}><a href="#" style={{color: '#adb5bd', textDecoration: 'none'}}>About Us</a></li>
              <li style={{marginBottom: '8px'}}><a href="#" style={{color: '#adb5bd', textDecoration: 'none'}}>Contact</a></li>
              <li style={{marginBottom: '8px'}}><a href="#" style={{color: '#adb5bd', textDecoration: 'none'}}>Shipping Info</a></li>
              <li style={{marginBottom: '8px'}}><a href="#" style={{color: '#adb5bd', textDecoration: 'none'}}>Returns</a></li>
            </ul>
          </div>
          <div>
            <h4 style={{margin: '0 0 1rem 0', fontSize: '1rem'}}>Customer Service</h4>
            <ul style={{listStyle: 'none', margin: 0, padding: 0}}>
              <li style={{marginBottom: '8px'}}><a href="#" style={{color: '#adb5bd', textDecoration: 'none'}}>Help Center</a></li>
              <li style={{marginBottom: '8px'}}><a href="#" style={{color: '#adb5bd', textDecoration: 'none'}}>Track Order</a></li>
              <li style={{marginBottom: '8px'}}><a href="#" style={{color: '#adb5bd', textDecoration: 'none'}}>Support</a></li>
              <li style={{marginBottom: '8px'}}><a href="#" style={{color: '#adb5bd', textDecoration: 'none'}}>FAQ</a></li>
            </ul>
          </div>
        </div>
        <div style={{borderTop: '1px solid #495057', paddingTop: '1rem', textAlign: 'center', color: '#adb5bd', fontSize: '0.9rem'}}>
          <p style={{margin: 0}}>© 2024 TechStore. All rights reserved. | Built with React & FastAPI</p>
        </div>
      </div>
    </footer>
  );
}

function ProductCatalog({products, onAddToCart}) {
  return (
    <div style={{padding: '2rem', maxWidth: '1200px', margin: '0 auto'}}>
      <div style={{textAlign: 'center', marginBottom: '3rem'}}>
        <h2 style={{fontSize: '2.5rem', margin: '0 0 1rem 0', color: '#343a40'}}>Products ({products.length})</h2>
        <p style={{fontSize: '1.1rem', color: '#6c757d', margin: 0}}>Discover our extensive collection of premium electronics</p>
      </div>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem'}}>
        {products.map(product => (
          <div key={product.id} style={{background: 'white', border: '1px solid #e9ecef', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer'}} onMouseEnter={(e) => {e.target.style.transform = 'translateY(-4px)'; e.target.style.boxShadow = '0 8px 25px rgba(0,0,0,0.15)';}} onMouseLeave={(e) => {e.target.style.transform = 'translateY(0)'; e.target.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';}}>
            <div style={{position: 'relative'}}>
              <img src={product.image_url} alt={product.name} style={{width: '100%', height: '220px', objectFit: 'cover'}} />
              <div style={{position: 'absolute', top: '12px', right: '12px', background: product.stock > 10 ? '#28a745' : '#ffc107', color: 'white', padding: '4px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold'}}>
                {product.stock > 10 ? 'In Stock' : 'Low Stock'}
              </div>
            </div>
            <div style={{padding: '1.5rem'}}>
              <h3 style={{margin: '0 0 0.5rem 0', fontSize: '1.3rem', color: '#343a40'}}>{product.name}</h3>
              <p style={{margin: '0 0 1rem 0', color: '#6c757d', fontSize: '0.95rem', lineHeight: '1.5'}}>{product.description}</p>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem'}}>
                <span style={{fontSize: '1.4rem', fontWeight: 'bold', color: '#667eea'}}>${product.price}</span>
                <span style={{fontSize: '0.9rem', color: '#6c757d'}}>{product.stock} available</span>
              </div>
              <button onClick={() => onAddToCart(product)} style={{width: '100%', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none', padding: '12px 20px', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold', transition: 'opacity 0.2s'}} onMouseEnter={(e) => e.target.style.opacity = '0.9'} onMouseLeave={(e) => e.target.style.opacity = '1'}>
                🛒 Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CartSummary({cart, onRemove, onCheckout}) {
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  return (
    <div style={{position: 'fixed', bottom: '20px', right: '20px', background: 'white', border: '1px solid #e9ecef', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 8px 25px rgba(0,0,0,0.15)', maxWidth: '350px', zIndex: 1000}}>
      <h3 style={{margin: '0 0 1rem 0', color: '#343a40', fontSize: '1.2rem'}}>🛒 Cart Summary</h3>
      <div style={{maxHeight: '200px', overflowY: 'auto', marginBottom: '1rem'}}>
        {cart.map(item => (
          <div key={item.id} style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', padding: '8px', background: '#f8f9fa', borderRadius: '6px'}}>
            <div style={{flex: 1}}>
              <div style={{fontSize: '0.9rem', fontWeight: '500', color: '#343a40'}}>{item.name}</div>
              <div style={{fontSize: '0.8rem', color: '#6c757d'}}>Qty: {item.quantity}</div>
            </div>
            <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
              <span style={{fontSize: '0.9rem', fontWeight: 'bold', color: '#667eea'}}>${(item.price * item.quantity).toFixed(2)}</span>
              <button onClick={() => onRemove(item.id)} style={{background: '#dc3545', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem'}}>×</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{borderTop: '2px solid #e9ecef', paddingTop: '12px', marginBottom: '12px'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span style={{fontSize: '1.1rem', fontWeight: 'bold', color: '#343a40'}}>Total:</span>
          <span style={{fontSize: '1.3rem', fontWeight: 'bold', color: '#667eea'}}>${total.toFixed(2)}</span>
        </div>
      </div>
      <button onClick={onCheckout} style={{width: '100%', background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)', color: 'white', border: 'none', padding: '12px', borderRadius: '8px', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold', transition: 'opacity 0.2s'}} onMouseEnter={(e) => e.target.style.opacity = '0.9'} onMouseLeave={(e) => e.target.style.opacity = '1'}>
        💳 Proceed to Checkout
      </button>
    </div>
  );
}

function LoginForm({onLogin, onRegister, onClose}) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isLogin) {
      onLogin(email, password);
    } else {
      onRegister(email, password, firstName, lastName);
    }
  };

  return (
    <div style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
      <div style={{background: 'white', padding: '2rem', borderRadius: '8px', minWidth: '300px'}}>
        <h2>{isLogin ? 'Login' : 'Register'}</h2>
        <form onSubmit={handleSubmit}>
          <input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px'}} />
          <input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px'}} />
          {!isLogin && (
            <>
              <input type="text" placeholder="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required style={{width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px'}} />
              <input type="text" placeholder="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} required style={{width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px'}} />
            </>
          )}
          <button type="submit" style={{width: '100%', background: '#007bff', color: 'white', border: 'none', padding: '10px', borderRadius: '4px', cursor: 'pointer', marginBottom: '10px'}}>{isLogin ? 'Login' : 'Register'}</button>
        </form>
        <button onClick={() => setIsLogin(!isLogin)} style={{background: 'none', border: 'none', color: '#007bff', cursor: 'pointer'}}>{isLogin ? 'Need to register?' : 'Already have account?'}</button>
        <button onClick={onClose} style={{float: 'right', background: 'none', border: 'none', cursor: 'pointer'}}>×</button>
      </div>
    </div>
  );
}

function Checkout({cart, onCheckout, onBack}) {
  const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  return (
    <div style={{padding: '2rem', maxWidth: '600px', margin: '0 auto'}}>
      <h2>Checkout</h2>
      <div style={{marginBottom: '2rem'}}>
        <h3>Order Summary</h3>
        {cart.map(item => (
          <div key={item.id} style={{display: 'flex', justifyContent: 'space-between', padding: '10px', borderBottom: '1px solid #eee'}}>
            <span>{item.name} x{item.quantity}</span>
            <span>${(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}
        <div style={{display: 'flex', justifyContent: 'space-between', padding: '10px', fontWeight: 'bold', fontSize: '1.2em'}}>
          <span>Total:</span>
          <span>${total.toFixed(2)}</span>
        </div>
      </div>
      
      <div style={{marginBottom: '2rem'}}>
        <h3>ECS Service Connect Demo</h3>
        <p style={{color: '#6c757d', fontSize: '0.9rem', marginBottom: '1rem'}}>This checkout demonstrates inter-service communication via ECS Service Connect. The Order Service will validate products by calling the Product Service through the service mesh.</p>
        <h3>Payment Information (Mock)</h3>
        <input type="text" placeholder="Card Number" style={{width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ddd', borderRadius: '4px'}} />
        <div style={{display: 'flex', gap: '10px'}}>
          <input type="text" placeholder="MM/YY" style={{flex: 1, padding: '10px', border: '1px solid #ddd', borderRadius: '4px'}} />
          <input type="text" placeholder="CVV" style={{flex: 1, padding: '10px', border: '1px solid #ddd', borderRadius: '4px'}} />
        </div>
      </div>
      
      <div style={{display: 'flex', gap: '10px'}}>
        <button onClick={onBack} style={{flex: 1, background: '#6c757d', color: 'white', border: 'none', padding: '15px', borderRadius: '4px', cursor: 'pointer'}}>Back</button>
        <button onClick={onCheckout} style={{flex: 1, background: '#28a745', color: 'white', border: 'none', padding: '15px', borderRadius: '4px', cursor: 'pointer'}}>Place Order</button>
      </div>
    </div>
  );
}

export default App;