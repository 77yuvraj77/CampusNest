import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { api, imageFor, money } from './api';

function AppShell() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [toast, setToast] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api('/auth/me').then((data) => setUser(data.user)).catch(() => setUser(null)).finally(() => setAuthReady(true));
  }, []);

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(window.__campusNestToast);
    window.__campusNestToast = window.setTimeout(() => setToast(''), 3200);
  }, []);

  async function logout() {
    try { await api('/auth/logout', { method: 'POST', body: {} }); }
    catch (error) { notify(error.message); }
    setUser(null);
    notify('You have been signed out.');
    navigate('/');
  }

  return (
    <>
      <Navbar user={user} onLogout={logout} />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home user={user} notify={notify} />} />
          <Route path="/property/:id" element={<PropertyDetails user={user} notify={notify} />} />
          <Route path="/login" element={<AuthPage mode="login" setUser={setUser} notify={notify} />} />
          <Route path="/register" element={<AuthPage mode="register" setUser={setUser} notify={notify} />} />
          <Route path="/favorites" element={<Favorites user={user} notify={notify} authReady={authReady} />} />
          <Route path="/admin" element={<Admin user={user} notify={notify} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      {toast && <div className="toast-message"><i className="bi bi-check-circle-fill me-2" />{toast}</div>}
    </>
  );
}

function Navbar({ user, onLogout }) {
  return (
    <nav className="navbar navbar-expand-lg site-navbar sticky-top">
      <div className="container">
        <Link className="navbar-brand brand-mark" to="/"><span className="brand-icon"><i className="bi bi-buildings-fill" /></span>campus<span>nest</span></Link>
        <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav" aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation"><span className="navbar-toggler-icon" /></button>
        <div className="collapse navbar-collapse" id="mainNav">
          <div className="navbar-nav mx-auto nav-links">
            <NavLink className="nav-link" to="/">Explore stays</NavLink>
            {user && user.role === 'student' && <NavLink className="nav-link" to="/favorites">Saved stays</NavLink>}
            {user?.role === 'admin' && <NavLink className="nav-link" to="/admin">Admin dashboard</NavLink>}
          </div>
          <div className="d-flex align-items-center gap-2 nav-actions">
            {user ? <>
              <span className="user-greeting d-none d-lg-inline">Hi, {user.name.split(' ')[0]}</span>
              {user.role === 'admin' && <Link className="btn btn-soft btn-sm" to="/admin">Dashboard</Link>}
              <button className="btn btn-outline-dark btn-sm" onClick={onLogout}>Sign out</button>
            </> : <>
              <Link className="btn btn-link nav-login" to="/login">Log in</Link>
              <Link className="btn btn-primary btn-sm px-3" to="/register">Create account</Link>
            </>}
          </div>
        </div>
      </div>
    </nav>
  );
}

function Home({ user, notify }) {
  const [filters, setFilters] = useState({ q: '', city: '', type: '', gender: '', max_rent: '', sort: 'recommended' });
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    return params.toString();
  }, [filters]);

  const loadProperties = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const data = await api(`/properties${queryString ? `?${queryString}` : ''}`);
      setProperties(data.properties || []);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [queryString]);

  useEffect(() => { loadProperties(); }, [loadProperties]);

  function updateFilter(key, value) { setFilters((old) => ({ ...old, [key]: value })); }
  function clearFilters() { setFilters({ q: '', city: '', type: '', gender: '', max_rent: '', sort: 'recommended' }); }

  async function toggleSave(propertyId) {
    if (!user) { notify('Log in to save a property.'); return; }
    try { await api('/favorites', { method: 'POST', body: { property_id: propertyId } }); notify('Property saved to your list.'); }
    catch (err) { notify(err.message); }
  }

  return (
    <>
      <section className="hero-section">
        <div className="container hero-container">
          <div className="hero-copy">
            <div className="eyebrow"><span /> A better way to find your student home</div>
            <h1>Your next chapter<br /><em>starts here.</em></h1>
            <p className="hero-description">Find a place that feels right. Explore student-friendly PGs, hostels and shared rooms near your campus.</p>
            <div className="hero-points"><span><i className="bi bi-check-circle-fill" /> Student-first stays</span><span><i className="bi bi-check-circle-fill" /> Compare your options</span></div>
          </div>
          <div className="hero-art">
            <div className="hero-photo-wrap"><img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200" alt="Warm, furnished student accommodation" /></div>
            <div className="floating-note"><span className="note-icon"><i className="bi bi-house-heart-fill" /></span><div><strong>Find your fit</strong><small>Places for student life</small></div></div>
            <div className="hero-sticker"><i className="bi bi-geo-alt-fill" /><span>Closer to<br />what matters</span></div>
          </div>
        </div>
      </section>

      <section className="search-section container" id="explore">
        <div className="search-panel">
          <div className="search-heading"><div><span className="section-kicker">DISCOVER YOUR SPACE</span><h2>Find a stay that fits your life</h2></div><span className="search-count"><i className="bi bi-house-door" /> {properties.length} stays to explore</span></div>
          <div className="row g-3 align-items-end">
            <div className="col-lg-4 col-md-6"><label className="form-label">Search</label><div className="input-icon"><i className="bi bi-search" /><input className="form-control" value={filters.q} onChange={(e) => updateFilter('q', e.target.value)} placeholder="Property, area or city" /></div></div>
            <div className="col-lg-2 col-md-6"><label className="form-label">City</label><select className="form-select" value={filters.city} onChange={(e) => updateFilter('city', e.target.value)}><option value="">All cities</option>{['Lucknow','Delhi','Jaipur','Pune','Bengaluru','Noida'].map((city) => <option key={city}>{city}</option>)}</select></div>
            <div className="col-lg-2 col-md-4"><label className="form-label">Stay type</label><select className="form-select" value={filters.type} onChange={(e) => updateFilter('type', e.target.value)}><option value="">All types</option><option>PG</option><option>Hostel</option><option>Shared Room</option></select></div>
            <div className="col-lg-2 col-md-4"><label className="form-label">For</label><select className="form-select" value={filters.gender} onChange={(e) => updateFilter('gender', e.target.value)}><option value="">Anyone</option><option>Male</option><option>Female</option></select></div>
            <div className="col-lg-2 col-md-4"><label className="form-label">Max. monthly rent</label><select className="form-select" value={filters.max_rent} onChange={(e) => updateFilter('max_rent', e.target.value)}><option value="">No limit</option><option value="6000">₹6,000</option><option value="8000">₹8,000</option><option value="10000">₹10,000</option><option value="12000">₹12,000</option><option value="15000">₹15,000</option></select></div>
          </div>
          <div className="search-bottom"><span className="filter-hint"><i className="bi bi-sliders" /> Refine your search to find your kind of place.</span><button className="btn btn-link btn-sm clear-btn" onClick={clearFilters}>Clear filters</button></div>
        </div>
      </section>

      <section className="container listings-section">
        <div className="listings-heading"><div><span className="section-kicker">HANDPICKED FOR STUDENT LIFE</span><h2>Places worth calling home</h2><p>Thoughtful spaces for your next campus adventure.</p></div><div className="sort-control"><label htmlFor="sortSelect">Sort by</label><select id="sortSelect" className="form-select form-select-sm" value={filters.sort} onChange={(e) => updateFilter('sort', e.target.value)}><option value="recommended">Recommended</option><option value="rent_low">Rent: low to high</option><option value="rent_high">Rent: high to low</option><option value="newest">Recently added</option></select></div></div>
        {loading ? <div className="loading-state"><div className="spinner-border text-primary" role="status" /><span>Finding spaces for you…</span></div> : error ? <div className="alert alert-warning">{error}</div> : properties.length === 0 ? <EmptyState title="No stays match those filters" text="Try a different city or clear a few filters." action={<button className="btn btn-primary" onClick={clearFilters}>Clear filters</button>} /> :
          <div className="row g-4">{properties.map((property) => <div className="col-xl-4 col-md-6" key={property.id}><PropertyCard property={property} onSave={() => toggleSave(property.id)} /></div>)}</div>}
      </section>
      <section className="container why-section"><div className="why-card"><div><span className="section-kicker">MADE FOR THE MOVE</span><h2>Finding a place should feel exciting, not overwhelming.</h2><p>CampusNest brings useful details together so you can compare options and take the next step with confidence.</p></div><div className="why-features"><div><i className="bi bi-search-heart" /><strong>Explore clearly</strong><small>Filter the options that matter to you.</small></div><div><i className="bi bi-bookmark-heart" /><strong>Keep favourites</strong><small>Save spaces and come back later.</small></div><div><i className="bi bi-chat-square-text" /><strong>Ask directly</strong><small>Send an inquiry from the listing page.</small></div></div></div></section>
    </>
  );
}

function PropertyCard({ property, onSave }) {
  return (
    <article className="property-card">
      <Link to={`/property/${property.id}`} className="property-image-link"><div className="property-image"><img src={imageFor(property)} alt={property.title} loading="lazy" />{property.featured && <span className="featured-badge"><i className="bi bi-stars" /> Featured</span>}</div></Link>
      <div className="property-content">
        <div className="property-meta"><span>{property.property_type}</span><span><i className="bi bi-geo-alt" /> {property.locality}, {property.city}</span></div>
        <div className="property-title-row"><h3><Link to={`/property/${property.id}`}>{property.title}</Link></h3><button className="save-button" onClick={onSave} aria-label="Save property"><i className="bi bi-bookmark-plus" /></button></div>
        <div className="property-amenities">{(property.amenities || []).slice(0, 3).map((amenity) => <span key={amenity}>{amenity}</span>)}</div>
        <div className="property-card-footer"><div><strong>{money(property.monthly_rent)}</strong><small> / month</small></div><Link className="view-link" to={`/property/${property.id}`}>View details <i className="bi bi-arrow-up-right" /></Link></div>
      </div>
    </article>
  );
}

function PropertyDetails({ user, notify }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('Hi, I am interested in this accommodation. Could you please share more details and availability?');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setLoading(true);
    api(`/properties/${id}`).then((data) => setProperty(data.property)).catch((err) => notify(err.message)).finally(() => setLoading(false));
  }, [id, notify]);

  async function saveProperty() {
    if (!user) { navigate('/login'); return; }
    try { await api('/favorites', { method: 'POST', body: { property_id: Number(id) } }); notify('Saved to your favourites.'); }
    catch (err) { notify(err.message); }
  }

  async function sendInquiry(event) {
    event.preventDefault();
    if (!user) { notify('Please log in before sending an inquiry.'); navigate('/login'); return; }
    setSending(true);
    try { await api('/inquiries', { method: 'POST', body: { property_id: Number(id), message } }); notify('Your inquiry has been sent.'); }
    catch (err) { notify(err.message); }
    finally { setSending(false); }
  }

  if (loading) return <div className="page-container loading-state"><div className="spinner-border text-primary" /><span>Loading property…</span></div>;
  if (!property) return <div className="page-container"><EmptyState title="We couldn't find that stay" text="It may have been removed or is no longer available." action={<Link to="/" className="btn btn-primary">Explore stays</Link>} /></div>;

  return <div className="container page-container detail-page">
    <Link to="/" className="back-link"><i className="bi bi-arrow-left" /> Back to explore</Link>
    <div className="detail-layout">
      <div className="detail-main">
        <div className="detail-image"><img src={imageFor(property)} alt={property.title} /></div>
        <div className="detail-title-area"><div><span className="property-type-label">{property.property_type} · {property.gender_policy === 'Any' ? 'All students' : `${property.gender_policy} students`}</span><h1>{property.title}</h1><p><i className="bi bi-geo-alt" /> {property.address}</p></div><button className="btn btn-outline-dark" onClick={saveProperty}><i className="bi bi-bookmark-heart me-2" />Save</button></div>
        <div className="detail-facts"><div><i className="bi bi-cash-stack" /><span><small>Monthly rent</small><strong>{money(property.monthly_rent)}</strong></span></div><div><i className="bi bi-wallet2" /><span><small>Security deposit</small><strong>{money(property.deposit)}</strong></span></div><div><i className="bi bi-house-check" /><span><small>Beds available</small><strong>{property.available_beds}</strong></span></div></div>
        <section className="detail-section"><h2>About this place</h2><p>{property.description}</p></section>
        <section className="detail-section"><h2>What you'll get</h2><div className="amenity-grid">{(property.amenities || []).map((item) => <span key={item}><i className="bi bi-check2-circle" />{item}</span>)}</div></section>
        <section className="detail-section contact-details"><h2>Accommodation contact</h2><p className="mb-1"><strong>{property.contact_name}</strong></p><p className="mb-0"><i className="bi bi-telephone me-2" />{property.contact_phone}</p><small>Use the inquiry form to express interest. Confirm all terms directly before making any payment.</small></section>
      </div>
      <aside className="inquiry-card"><span className="section-kicker">TAKE THE NEXT STEP</span><h2>Interested in this stay?</h2><p>Send a message to let the accommodation contact know you're interested.</p><div className="inquiry-price"><strong>{money(property.monthly_rent)}</strong><span>/ month</span></div><form onSubmit={sendInquiry}><label className="form-label" htmlFor="inquiryMessage">Your message</label><textarea className="form-control" id="inquiryMessage" rows="5" value={message} onChange={(e) => setMessage(e.target.value)} minLength={10} maxLength={1200} required /><button className="btn btn-primary w-100 mt-3" disabled={sending}>{sending ? 'Sending…' : 'Send inquiry'} <i className="bi bi-arrow-up-right ms-2" /></button></form><div className="safe-note"><i className="bi bi-shield-check" /> Never pay a deposit before verifying the property and provider.</div></aside>
    </div>
  </div>;
}

function AuthPage({ mode, setUser, notify }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isRegister = mode === 'register';
  function update(key, value) { setForm((old) => ({ ...old, [key]: value })); }
  async function submit(event) {
    event.preventDefault(); setError(''); setLoading(true);
    try {
      const data = await api(`/auth/${mode}`, { method: 'POST', body: form });
      setUser(data.user); notify(isRegister ? 'Your CampusNest account is ready.' : 'Welcome back!'); navigate(data.user.role === 'admin' ? '/admin' : '/');
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  return <div className="auth-page container"><div className="auth-visual"><div className="auth-visual-overlay"><span className="section-kicker">YOUR SPACE, YOUR PACE</span><h1>A place to land.<br /><em>Room to grow.</em></h1><p>Make the move to student life a little easier with a space that feels like yours.</p></div></div><div className="auth-form-wrap"><div className="auth-form-card"><span className="section-kicker">{isRegister ? 'JOIN CAMPUSNEST' : 'WELCOME BACK'}</span><h2>{isRegister ? 'Create your account' : 'Log in to CampusNest'}</h2><p>{isRegister ? 'Save the stays you love and reach out to accommodation providers.' : 'Pick up where you left off and revisit your saved stays.'}</p>
    {error && <div className="alert alert-danger py-2">{error}</div>}
    <form onSubmit={submit}>{isRegister && <div className="mb-3"><label className="form-label">Full name</label><input className="form-control" value={form.name} onChange={(e) => update('name', e.target.value)} required maxLength={100} placeholder="Your name" /></div>}<div className="mb-3"><label className="form-label">Email address</label><input type="email" className="form-control" value={form.email} onChange={(e) => update('email', e.target.value)} required placeholder="you@example.com" /></div><div className="mb-3"><label className="form-label">Password</label><input type="password" className="form-control" value={form.password} onChange={(e) => update('password', e.target.value)} required minLength={isRegister ? 8 : 1} placeholder={isRegister ? 'At least 8 characters' : 'Your password'} /></div><button className="btn btn-primary w-100 mt-2" disabled={loading}>{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'} <i className="bi bi-arrow-right ms-2" /></button></form>
    <div className="auth-switch">{isRegister ? 'Already have an account?' : 'New to CampusNest?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link></div>
    {!isRegister && <div className="demo-credentials"><strong>Demo accounts</strong><span>Student: student@campusnest.test / Student@123</span><span>Admin: admin@campusnest.test / Admin@123</span></div>}
  </div></div></div>;
}

function Favorites({ user, notify, authReady }) {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const load = useCallback(async () => {
    if (!authReady) return;
    if (!user) { setLoading(false); return; }
    try { const data = await api('/favorites'); setProperties(data.properties || []); }
    catch (err) { notify(err.message); }
    finally { setLoading(false); }
  }, [user, authReady, notify]);
  useEffect(() => { load(); }, [load]);
  async function remove(id) { try { await api(`/favorites/${id}`, { method: 'DELETE' }); setProperties((items) => items.filter((item) => item.id !== id)); notify('Removed from saved stays.'); } catch (err) { notify(err.message); } }
  if (!authReady || loading) return <div className="page-container loading-state"><div className="spinner-border text-primary" /></div>;
  if (!user) return <div className="page-container"><EmptyState title="Log in to see your saved stays" text="Your favourites will be waiting here when you sign in." action={<button className="btn btn-primary" onClick={() => navigate('/login')}>Log in</button>} /></div>;
  return <div className="container page-container"><div className="page-heading"><span className="section-kicker">YOUR SHORTLIST</span><h1>Saved stays</h1><p>All the places you've bookmarked, in one spot.</p></div>{properties.length ? <div className="row g-4">{properties.map((p) => <div className="col-xl-4 col-md-6" key={p.id}><PropertyCard property={p} onSave={() => remove(p.id)} /></div>)}</div> : <EmptyState title="No saved stays yet" text="Browse the listings and bookmark places you'd like to revisit." action={<Link className="btn btn-primary" to="/">Explore stays</Link>} />}</div>;
}

const emptyProperty = { title: '', city: 'Lucknow', locality: '', address: '', property_type: 'PG', gender_policy: 'Any', monthly_rent: '', deposit: '0', available_beds: '1', description: '', amenities: 'Wi-Fi, Meals', image_url: '', contact_name: '', contact_phone: '', featured: false };

function Admin({ user, notify }) {
  const [summary, setSummary] = useState(null);
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [form, setForm] = useState(emptyProperty);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('properties');
  const navigate = useNavigate();

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [s,p,i] = await Promise.all([api('/admin/summary'), api('/admin/properties'), api('/admin/inquiries')]);
      setSummary(s.summary); setProperties(p.properties || []); setInquiries(i.inquiries || []);
    } catch (err) { setError(err.message); }
  }, [user]);
  useEffect(() => { if (user?.role === 'admin') load(); }, [user, load]);

  if (!user) return <div className="page-container"><EmptyState title="Administrator sign-in required" text="Log in with the demo admin account to manage CampusNest." action={<button className="btn btn-primary" onClick={() => navigate('/login')}>Go to login</button>} /></div>;
  if (user.role !== 'admin') return <div className="page-container"><EmptyState title="This page is for administrators" text="Your student account does not have permission to manage listings." action={<Link to="/" className="btn btn-primary">Back to explore</Link>} /></div>;

  function updateForm(key, value) { setForm((old) => ({ ...old, [key]: value })); }
  function editProperty(property) {
    setEditing(property.id);
    setForm({ ...property, amenities: (property.amenities || []).join(', '), monthly_rent: String(property.monthly_rent), deposit: String(property.deposit), available_beds: String(property.available_beds) });
    setTab('properties'); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function resetForm() { setForm(emptyProperty); setEditing(null); }
  async function saveProperty(event) {
    event.preventDefault(); setBusy(true); setError('');
    const payload = { ...form, amenities: form.amenities.split(',').map((v) => v.trim()).filter(Boolean), monthly_rent: Number(form.monthly_rent), deposit: Number(form.deposit), available_beds: Number(form.available_beds) };
    try {
      await api(editing ? `/admin/properties/${editing}` : '/admin/properties', { method: editing ? 'PUT' : 'POST', body: payload });
      notify(editing ? 'Listing updated.' : 'New listing published.'); resetForm(); await load();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function archiveProperty(id) {
    if (!window.confirm('Archive this listing? It will no longer appear in public search.')) return;
    try { await api(`/admin/properties/${id}`, { method: 'DELETE' }); notify('Listing archived.'); await load(); }
    catch (err) { notify(err.message); }
  }
  async function changeInquiry(id, status) {
    try { await api(`/admin/inquiries/${id}`, { method: 'PATCH', body: { status } }); notify('Inquiry status updated.'); await load(); }
    catch (err) { notify(err.message); }
  }

  return <div className="container page-container admin-page">
    <div className="admin-heading"><div><span className="section-kicker">CAMPUSNEST CONTROL ROOM</span><h1>Admin dashboard</h1><p>Manage property information and student inquiries.</p></div><span className="admin-chip"><i className="bi bi-shield-lock" /> Administrator</span></div>
    {error && <div className="alert alert-warning">{error}</div>}
    <div className="row g-3 admin-stats">{[{label:'Published stays',value:summary?.properties ?? '—',icon:'bi-house-check'},{label:'Student accounts',value:summary?.students ?? '—',icon:'bi-people'},{label:'New inquiries',value:summary?.new_inquiries ?? '—',icon:'bi-chat-dots'},{label:'Total inquiries',value:summary?.all_inquiries ?? '—',icon:'bi-inbox'}].map((item) => <div className="col-lg-3 col-6" key={item.label}><div className="stat-card"><span><i className={`bi ${item.icon}`} /></span><small>{item.label}</small><strong>{item.value}</strong></div></div>)}</div>
    <div className="admin-tabs"><button className={tab==='properties'?'active':''} onClick={()=>setTab('properties')}>Property listings <span>{properties.length}</span></button><button className={tab==='inquiries'?'active':''} onClick={()=>setTab('inquiries')}>Inquiries <span>{inquiries.length}</span></button></div>
    {tab === 'properties' ? <div className="admin-content-grid">
      <section className="admin-panel"><div className="panel-heading"><div><span className="section-kicker">{editing ? 'UPDATE DETAILS' : 'ADD A NEW STAY'}</span><h2>{editing ? 'Edit property' : 'Create listing'}</h2></div>{editing && <button className="btn btn-sm btn-link" onClick={resetForm}>Cancel edit</button>}</div>
        <form onSubmit={saveProperty} className="admin-form"><div className="mb-3"><label className="form-label">Property title</label><input className="form-control" value={form.title} onChange={(e)=>updateForm('title',e.target.value)} required /></div><div className="row g-2"><div className="col-6"><label className="form-label">City</label><input className="form-control" value={form.city} onChange={(e)=>updateForm('city',e.target.value)} required /></div><div className="col-6"><label className="form-label">Locality</label><input className="form-control" value={form.locality} onChange={(e)=>updateForm('locality',e.target.value)} required /></div><div className="col-12"><label className="form-label">Full address</label><input className="form-control" value={form.address} onChange={(e)=>updateForm('address',e.target.value)} required /></div><div className="col-6"><label className="form-label">Stay type</label><select className="form-select" value={form.property_type} onChange={(e)=>updateForm('property_type',e.target.value)}><option>PG</option><option>Hostel</option><option>Shared Room</option></select></div><div className="col-6"><label className="form-label">Occupancy</label><select className="form-select" value={form.gender_policy} onChange={(e)=>updateForm('gender_policy',e.target.value)}><option>Any</option><option>Male</option><option>Female</option></select></div><div className="col-4"><label className="form-label">Rent / month</label><input type="number" min="0" className="form-control" value={form.monthly_rent} onChange={(e)=>updateForm('monthly_rent',e.target.value)} required /></div><div className="col-4"><label className="form-label">Deposit</label><input type="number" min="0" className="form-control" value={form.deposit} onChange={(e)=>updateForm('deposit',e.target.value)} /></div><div className="col-4"><label className="form-label">Beds</label><input type="number" min="0" className="form-control" value={form.available_beds} onChange={(e)=>updateForm('available_beds',e.target.value)} required /></div><div className="col-12"><label className="form-label">Description</label><textarea className="form-control" rows="3" value={form.description} onChange={(e)=>updateForm('description',e.target.value)} required /></div><div className="col-12"><label className="form-label">Amenities (comma separated)</label><input className="form-control" value={form.amenities} onChange={(e)=>updateForm('amenities',e.target.value)} /></div><div className="col-12"><label className="form-label">Image URL (optional)</label><input type="url" className="form-control" value={form.image_url || ''} onChange={(e)=>updateForm('image_url',e.target.value)} placeholder="https://…" /></div><div className="col-6"><label className="form-label">Contact name</label><input className="form-control" value={form.contact_name} onChange={(e)=>updateForm('contact_name',e.target.value)} required /></div><div className="col-6"><label className="form-label">Contact phone</label><input className="form-control" value={form.contact_phone} onChange={(e)=>updateForm('contact_phone',e.target.value)} required /></div><div className="col-12"><div className="form-check"><input className="form-check-input" type="checkbox" checked={!!form.featured} id="featured" onChange={(e)=>updateForm('featured',e.target.checked)} /><label className="form-check-label" htmlFor="featured">Mark as featured</label></div></div></div><button className="btn btn-primary w-100 mt-3" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Publish listing'}</button></form>
      </section>
      <section className="admin-panel"><div className="panel-heading"><div><span className="section-kicker">YOUR CATALOGUE</span><h2>Property listings</h2></div><span className="text-muted small">{properties.length} records</span></div><div className="table-responsive"><table className="table admin-table align-middle"><thead><tr><th>Property</th><th>Rent</th><th>Status</th><th>Actions</th></tr></thead><tbody>{properties.map((p)=><tr key={p.id}><td><strong>{p.title}</strong><small>{p.locality}, {p.city}</small></td><td>{money(p.monthly_rent)}</td><td><span className={`status-pill ${p.status==='published'?'status-live':'status-muted'}`}>{p.status}</span></td><td><div className="d-flex gap-1"><button className="btn btn-sm btn-light" onClick={()=>editProperty(p)} title="Edit"><i className="bi bi-pencil" /></button>{p.status==='published'&&<button className="btn btn-sm btn-light text-danger" onClick={()=>archiveProperty(p.id)} title="Archive"><i className="bi bi-archive" /></button>}</div></td></tr>)}</tbody></table></div></section>
    </div> : <section className="admin-panel"><div className="panel-heading"><div><span className="section-kicker">STUDENT MESSAGES</span><h2>Accommodation inquiries</h2></div></div>{inquiries.length ? <div className="table-responsive"><table className="table admin-table align-middle"><thead><tr><th>Student / property</th><th>Message</th><th>Received</th><th>Status</th></tr></thead><tbody>{inquiries.map((item)=><tr key={item.id}><td><strong>{item.student_name}</strong><small>{item.student_email}</small><small>{item.property_title} · {item.property_city}</small></td><td className="inquiry-message">{item.message}</td><td>{new Date(item.created_at).toLocaleDateString('en-IN')}</td><td><select className="form-select form-select-sm" value={item.status} onChange={(e)=>changeInquiry(item.id,e.target.value)}><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select></td></tr>)}</tbody></table></div> : <p className="text-muted mb-0">No inquiries received yet.</p>}</section>}
  </div>;
}

function EmptyState({ title, text, action }) { return <div className="empty-state"><div className="empty-icon"><i className="bi bi-house-heart" /></div><h3>{title}</h3><p>{text}</p>{action}</div>; }
function NotFound() { return <div className="page-container"><EmptyState title="This page has moved" text="Let's get you back to finding a great place to stay." action={<Link className="btn btn-primary" to="/">Go home</Link>} /></div>; }
function Footer() { return <footer className="site-footer"><div className="container footer-inner"><Link className="navbar-brand brand-mark" to="/"><span className="brand-icon"><i className="bi bi-buildings-fill" /></span>campus<span>nest</span></Link><p>Find a place to feel at home while you find your future.</p><small>© {new Date().getFullYear()} CampusNest · Student accommodation discovery</small></div></footer>; }

export default function App() { return <BrowserRouter><AppShell /></BrowserRouter>; }
