import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getPets } from '../utils/api';
import './Home.css';

const Home = () => {
  const [pets, setPets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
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
      setLoading(true);
      const params = {
        page,
        limit: 12,
        ...filters,
      };
      // Remove empty filters
      Object.keys(params).forEach(key => {
        if (params[key] === '') delete params[key];
      });
      
      const { data } = await getPets(params);
      setPets(data.pets);
      setTotalPages(data.pages);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch pets');
      setLoading(false);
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pagination">
            <button
              onClick={() => setPage(prev => Math.max(prev - 1, 1))}
              disabled={page === 1}
              className="btn btn-page"
            >
              Previous
            </button>
            <span className="page-info">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(prev => Math.min(prev + 1, totalPages))}
              disabled={page === totalPages}
              className="btn btn-page"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;

