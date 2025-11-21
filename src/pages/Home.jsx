import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { getPets } from '../utils/api';
import './Home.css';

const Home = () => {
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const loaderRef = useRef(null);
  const [filters, setFilters] = useState({
    search: '',
    species: '',
    gender: '',
    size: '',
  });

  useEffect(() => {
    fetchPets();
  }, [page, filters]);

  const fetchPets = async () => {
    try {
      if (page === 1) setLoading(true);
      else setLoadingMore(true);

      const params = {
        page,
        limit: 5,
        ...filters,
      };
      // Remove empty filters
      Object.keys(params).forEach(key => {
        if (params[key] === '') delete params[key];
      });

      const { data } = await getPets(params);
      const items = data.pets || data.docs || data.data || [];
      const pages = data.pages || data.totalPages || 1;

      setTotalPages(pages);
      if (page === 1) setPets(items);
      else setPets((prev) => [...prev, ...items]);

      setLoading(false);
      setLoadingMore(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch pets');
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
    setPage(1); // Reset to first page when filters change
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchPets();
  };

  if (loading && pets.length === 0) {
    return <div className="loading">Loading pets...</div>;
  }

  // IntersectionObserver for infinite scroll
  useEffect(() => {
    const node = loaderRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !loadingMore && page < totalPages) {
          setPage((p) => p + 1);
        }
      },
      { root: null, rootMargin: '200px', threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [loaderRef.current, loadingMore, loading, page, totalPages]);

  return (
    <div className="home">
      <div className="hero">
        <h1>Find Your Perfect Companion</h1>
        <p>Give a loving home to a pet in need</p>
      </div>

      <div className="container">
        {/* Search and Filters */}
        <div className="filters-section">
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              name="search"
              placeholder="Search by name or breed..."
              value={filters.search}
              onChange={handleFilterChange}
              className="search-input"
            />
            <button type="submit" className="btn btn-search">Search</button>
          </form>

          <div className="filters">
            <select
              name="species"
              value={filters.species}
              onChange={handleFilterChange}
              className="filter-select"
            >
              <option value="">All Species</option>
              <option value="Dog">Dog</option>
              <option value="Cat">Cat</option>
              <option value="Bird">Bird</option>
              <option value="Rabbit">Rabbit</option>
              <option value="Other">Other</option>
            </select>

            <select
              name="gender"
              value={filters.gender}
              onChange={handleFilterChange}
              className="filter-select"
            >
              <option value="">All Genders</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>

            <select
              name="size"
              value={filters.size}
              onChange={handleFilterChange}
              className="filter-select"
            >
              <option value="">All Sizes</option>
              <option value="Small">Small</option>
              <option value="Medium">Medium</option>
              <option value="Large">Large</option>
            </select>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        {/* Pet Grid */}
        <div className="pets-grid">
          {pets.length === 0 ? (
            <div className="no-pets">No pets found matching your criteria</div>
          ) : (
              pets.map((pet) => (
              <div key={pet._id} className="pet-card">
                <img src={pet.image} alt={pet.name} className="pet-image" />
                <div className="pet-info">
                  <h3>{pet.name}</h3>
                  <p className="pet-breed">{pet.breed}</p>
                  <div className="pet-details">
                    <span className="badge">{pet.species}</span>
                    <span className="badge">{pet.gender}</span>
                    <span className="badge">{pet.age} years</span>
                  </div>
                  <Link to={`/pets/${pet._id}`} className="btn btn-view">
                    View Details
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        <div ref={loaderRef} className="loader">
          {loadingMore && <div className="loading">Loading more pets...</div>}
        </div>
      </div>
    </div>
  );
};

export default Home;

