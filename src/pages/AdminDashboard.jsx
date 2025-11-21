import { useState, useEffect, useRef } from 'react';
import {
  getPets,
  createPet,
  updatePet,
  deletePet,
  getAllApplications,
  updateApplicationStatus,
  getPetStats,
  getApplicationStats,
} from '../utils/api';
import './AdminDashboard.css';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [pets, setPets] = useState([]);
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({ pets: {}, applications: {} });
  const [loading, setLoading] = useState(true);
  // Infinite scroll state for admin lists
  const [petsPage, setPetsPage] = useState(1);
  const [petsLimit] = useState(20);
  const [petsTotalPages, setPetsTotalPages] = useState(1);
  const [petsLoadingMore, setPetsLoadingMore] = useState(false);
  const petsLoaderRef = useRef(null);

  const [appsPage, setAppsPage] = useState(1);
  const [appsLimit] = useState(20);
  const [appsTotalPages, setAppsTotalPages] = useState(1);
  const [appsLoadingMore, setAppsLoadingMore] = useState(false);
  const appsLoaderRef = useRef(null);
  const [showPetForm, setShowPetForm] = useState(false);
  const [editingPet, setEditingPet] = useState(null);
  const [petFormData, setPetFormData] = useState({
    name: '',
    species: 'Dog',
    breed: '',
    age: '',
    gender: 'Male',
    size: 'Medium',
    color: '',
    description: '',
    medicalHistory: '',
    vaccinated: false,
    neutered: false,
    image: '',
  });

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  // When switching to pets tab reset paging
  useEffect(() => {
    if (activeTab === 'pets') {
      setPets([]);
      setPetsPage(1);
      setPetsTotalPages(1);
    }
    if (activeTab === 'applications') {
      setApplications([]);
      setAppsPage(1);
      setAppsTotalPages(1);
    }
  }, [activeTab]);

  // Fetch pets pages for admin (infinite scroll)
  useEffect(() => {
    const fetchPetsPage = async () => {
      try {
        if (petsPage === 1) setLoading(true);
        else setPetsLoadingMore(true);
        console.log('[Admin] fetchPetsPage start', { petsPage });

        const { data } = await getPets({ status: '', page: petsPage, limit: petsLimit });
        const items = data.pets || data.docs || data.data || [];
        const pages = data.pages || data.totalPages || 1;

        console.log('[Admin] fetchPetsPage response', { itemsLength: items.length, pages });

        setPetsTotalPages(pages);
        if (petsPage === 1) setPets(items);
        else setPets((prev) => [...prev, ...items]);
      } catch (err) {
        console.error('Error fetching pets page:', err);
      } finally {
        setLoading(false);
        setPetsLoadingMore(false);
      }
    };

    if (activeTab === 'pets') fetchPetsPage();
  }, [petsPage, activeTab]);

  // Fetch applications pages for admin (infinite scroll)
  useEffect(() => {
    const fetchAppsPage = async () => {
      try {
        if (appsPage === 1) setLoading(true);
        else setAppsLoadingMore(true);

        const { data } = await getAllApplications({ page: appsPage, limit: appsLimit });
        const items = data.applications || data.docs || data.data || [];
        const pages = data.pages || data.totalPages || 1;

        setAppsTotalPages(pages);
        if (appsPage === 1) setApplications(items);
        else setApplications((prev) => [...prev, ...items]);
      } catch (err) {
        console.error('Error fetching applications page:', err);
      } finally {
        setLoading(false);
        setAppsLoadingMore(false);
      }
    };

    if (activeTab === 'applications') fetchAppsPage();
  }, [appsPage, activeTab]);

  // IntersectionObserver for pets — re-run when pets list or paging state changes
  useEffect(() => {
    const node = petsLoaderRef.current;
    if (!node || activeTab !== 'pets') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        console.log('[Admin] pets observer entry', { isIntersecting: first.isIntersecting, petsPage, petsTotalPages, petsLoadingMore });
        if (first.isIntersecting && !petsLoadingMore && petsPage < petsTotalPages) {
          console.log('[Admin] pets observer triggering next page');
          setPetsPage((p) => p + 1);
        }
      },
      { root: null, rootMargin: '200px', threshold: 0 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [pets.length, petsLoadingMore, petsPage, petsTotalPages, activeTab]);

  // IntersectionObserver for applications — re-run when applications list or paging state changes
  useEffect(() => {
    const node = appsLoaderRef.current;
    if (!node || activeTab !== 'applications') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        console.log('[Admin] apps observer entry', { isIntersecting: first.isIntersecting, appsPage, appsTotalPages, appsLoadingMore });
        if (first.isIntersecting && !appsLoadingMore && appsPage < appsTotalPages) {
          console.log('[Admin] apps observer triggering next page');
          setAppsPage((p) => p + 1);
        }
      },
      { root: null, rootMargin: '200px', threshold: 0 }
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [applications.length, appsLoadingMore, appsPage, appsTotalPages, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'overview') {
        const [petStatsRes, appStatsRes] = await Promise.all([
          getPetStats(),
          getApplicationStats(),
        ]);
        setStats({
          pets: petStatsRes.data,
          applications: appStatsRes.data,
        });
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    }
    setLoading(false);
  };

  const handlePetFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    setPetFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handlePetSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingPet) {
        await updatePet(editingPet._id, petFormData);
        alert('Pet updated successfully!');
      } else {
        await createPet(petFormData);
        alert('Pet added successfully!');
      }
      setShowPetForm(false);
      setEditingPet(null);
      resetPetForm();
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save pet');
    }
  };

  const handleEditPet = (pet) => {
    setEditingPet(pet);
    setPetFormData({
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      age: pet.age,
      gender: pet.gender,
      size: pet.size,
      color: pet.color,
      description: pet.description,
      medicalHistory: pet.medicalHistory,
      vaccinated: pet.vaccinated,
      neutered: pet.neutered,
      image: pet.image,
    });
    setShowPetForm(true);
  };

  const handleDeletePet = async (id) => {
    if (!window.confirm('Are you sure you want to delete this pet?')) return;
    try {
      await deletePet(id);
      alert('Pet deleted successfully!');
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to delete pet');
    }
  };

  const handleApplicationAction = async (id, status, adminNotes = '') => {
    try {
      await updateApplicationStatus(id, { status, adminNotes });
      alert(`Application ${status.toLowerCase()} successfully!`);
      fetchData();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update application');
    }
  };

  const resetPetForm = () => {
    setPetFormData({
      name: '',
      species: 'Dog',
      breed: '',
      age: '',
      gender: 'Male',
      size: 'Medium',
      color: '',
      description: '',
      medicalHistory: '',
      vaccinated: false,
      neutered: false,
      image: '',
    });
  };

  return (
    <div className="admin-dashboard">
      <div className="container">
        <h1>Admin Dashboard</h1>

        <div className="admin-tabs">
          <button
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`tab-btn ${activeTab === 'pets' ? 'active' : ''}`}
            onClick={() => setActiveTab('pets')}
          >
            Manage Pets
          </button>
          <button
            className={`tab-btn ${activeTab === 'applications' ? 'active' : ''}`}
            onClick={() => setActiveTab('applications')}
          >
            Applications
          </button>
        </div>

        {loading ? (
          <div className="loading">Loading...</div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <div className="overview-section">
                <div className="stats-grid">
                  <div className="stat-card">
                    <h3>Total Pets</h3>
                    <p className="stat-number">{stats.pets.total || 0}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Available</h3>
                    <p className="stat-number">{stats.pets.available || 0}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Pending</h3>
                    <p className="stat-number">{stats.pets.pending || 0}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Adopted</h3>
                    <p className="stat-number">{stats.pets.adopted || 0}</p>
                  </div>
                </div>

                <div className="stats-grid">
                  <div className="stat-card">
                    <h3>Total Applications</h3>
                    <p className="stat-number">{stats.applications.total || 0}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Pending</h3>
                    <p className="stat-number">{stats.applications.pending || 0}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Approved</h3>
                    <p className="stat-number">{stats.applications.approved || 0}</p>
                  </div>
                  <div className="stat-card">
                    <h3>Rejected</h3>
                    <p className="stat-number">{stats.applications.rejected || 0}</p>
                  </div>
                </div>
                <div ref={petsLoaderRef} className="loader" style={{ minHeight: '20px' }}>
                  {petsLoadingMore && <div className="loading">Loading more pets...</div>}
                </div>
              </div>
            )}

            {activeTab === 'pets' && (
              <div className="pets-section">
                <div className="section-header">
                  <h2>Manage Pets</h2>
                  <button
                    onClick={() => {
                      setShowPetForm(true);
                      setEditingPet(null);
                      resetPetForm();
                    }}
                    className="btn btn-add"
                  >
                    + Add New Pet
                  </button>
                </div>

                {showPetForm && (
                  <div className="modal-overlay" onClick={() => setShowPetForm(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                      <h3>{editingPet ? 'Edit Pet' : 'Add New Pet'}</h3>
                      <form onSubmit={handlePetSubmit} className="pet-form">
                        <div className="form-row">
                          <div className="form-group">
                            <label>Name *</label>
                            <input
                              type="text"
                              name="name"
                              value={petFormData.name}
                              onChange={handlePetFormChange}
                              required
                            />
                          </div>
                          <div className="form-group">
                            <label>Species *</label>
                            <select
                              name="species"
                              value={petFormData.species}
                              onChange={handlePetFormChange}
                              required
                            >
                              <option value="Dog">Dog</option>
                              <option value="Cat">Cat</option>
                              <option value="Bird">Bird</option>
                              <option value="Rabbit">Rabbit</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                        </div>

                        <div className="form-row">
                          <div className="form-group">
                            <label>Breed *</label>
                            <input
                              type="text"
                              name="breed"
                              value={petFormData.breed}
                              onChange={handlePetFormChange}
                              required
                            />
                          </div>
                          <div className="form-group">
                            <label>Age *</label>
                            <input
                              type="number"
                              name="age"
                              value={petFormData.age}
                              onChange={handlePetFormChange}
                              required
                              min="0"
                            />
                          </div>
                        </div>

                        <div className="form-row">
                          <div className="form-group">
                            <label>Gender *</label>
                            <select
                              name="gender"
                              value={petFormData.gender}
                              onChange={handlePetFormChange}
                              required
                            >
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                            </select>
                          </div>
                          <div className="form-group">
                            <label>Size *</label>
                            <select
                              name="size"
                              value={petFormData.size}
                              onChange={handlePetFormChange}
                              required
                            >
                              <option value="Small">Small</option>
                              <option value="Medium">Medium</option>
                              <option value="Large">Large</option>
                            </select>
                          </div>
                        </div>

                        <div className="form-group">
                          <label>Color</label>
                          <input
                            type="text"
                            name="color"
                            value={petFormData.color}
                            onChange={handlePetFormChange}
                          />
                        </div>

                        <div className="form-group">
                          <label>Description *</label>
                          <textarea
                            name="description"
                            value={petFormData.description}
                            onChange={handlePetFormChange}
                            required
                            rows="3"
                          />
                        </div>

                        <div className="form-group">
                          <label>Medical History</label>
                          <textarea
                            name="medicalHistory"
                            value={petFormData.medicalHistory}
                            onChange={handlePetFormChange}
                            rows="2"
                          />
                        </div>

                        <div className="form-group">
                          <label>Image URL</label>
                          <input
                            type="url"
                            name="image"
                            value={petFormData.image}
                            onChange={handlePetFormChange}
                            placeholder="https://example.com/image.jpg"
                          />
                        </div>

                        <div className="form-row">
                          <div className="form-group checkbox-group">
                            <label>
                              <input
                                type="checkbox"
                                name="vaccinated"
                                checked={petFormData.vaccinated}
                                onChange={handlePetFormChange}
                              />
                              Vaccinated
                            </label>
                          </div>
                          <div className="form-group checkbox-group">
                            <label>
                              <input
                                type="checkbox"
                                name="neutered"
                                checked={petFormData.neutered}
                                onChange={handlePetFormChange}
                              />
                              Neutered/Spayed
                            </label>
                          </div>
                        </div>

                        <div className="form-actions">
                          <button type="submit" className="btn btn-submit">
                            {editingPet ? 'Update Pet' : 'Add Pet'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowPetForm(false);
                              setEditingPet(null);
                            }}
                            className="btn btn-cancel"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                <div className="pets-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Image</th>
                        <th>Name</th>
                        <th>Species</th>
                        <th>Breed</th>
                        <th>Age</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pets.map((pet) => (
                        <tr key={pet._id}>
                          <td>
                            <img src={pet.image} alt={pet.name} className="table-pet-image" />
                          </td>
                          <td>{pet.name}</td>
                          <td>{pet.species}</td>
                          <td>{pet.breed}</td>
                          <td>{pet.age} years</td>
                          <td>
                            <span className={`status-badge status-${pet.status.toLowerCase()}`}>
                              {pet.status}
                            </span>
                          </td>
                          <td>
                            <button
                              onClick={() => handleEditPet(pet)}
                              className="btn btn-edit-small"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeletePet(pet._id)}
                              className="btn btn-delete-small"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div ref={appsLoaderRef} className="loader" style={{ minHeight: '20px' }}>
                  {appsLoadingMore && <div className="loading">Loading more applications...</div>}
                </div>
              </div>
            )}

            {activeTab === 'applications' && (
              <div className="applications-section">
                <h2>Adoption Applications</h2>
                <div className="applications-list">
                  {applications.map((app) => (
                    <div key={app._id} className="admin-application-card">
                      <div className="app-header">
                        <div className="app-pet-info">
                          <img src={app.pet.image} alt={app.pet.name} className="app-pet-image" />
                          <div>
                            <h3>{app.pet.name}</h3>
                            <p>{app.pet.species} - {app.pet.breed}</p>
                          </div>
                        </div>
                        <span className={`status-badge status-${app.status.toLowerCase()}`}>
                          {app.status}
                        </span>
                      </div>

                      <div className="app-user-info">
                        <h4>Applicant Information</h4>
                        <p><strong>Name:</strong> {app.user.name}</p>
                        <p><strong>Email:</strong> {app.user.email}</p>
                        <p><strong>Phone:</strong> {app.user.phone || 'N/A'}</p>
                        <p><strong>Address:</strong> {app.user.address || 'N/A'}</p>
                      </div>

                      <div className="app-details">
                        <h4>Application Details</h4>
                        <p><strong>Message:</strong> {app.message}</p>
                        {app.experience && (
                          <p><strong>Experience:</strong> {app.experience}</p>
                        )}
                        <p><strong>Living Space:</strong> {app.livingSpace}</p>
                        <p><strong>Has Other Pets:</strong> {app.hasOtherPets ? 'Yes' : 'No'}</p>
                        <p><strong>Applied On:</strong> {new Date(app.createdAt).toLocaleString()}</p>
                      </div>

                      {app.status === 'Pending' && (
                        <div className="app-actions">
                          <button
                            onClick={() => {
                              const notes = prompt('Add admin notes (optional):');
                              handleApplicationAction(app._id, 'Approved', notes || '');
                            }}
                            className="btn btn-approve"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => {
                              const notes = prompt('Reason for rejection:');
                              if (notes) {
                                handleApplicationAction(app._id, 'Rejected', notes);
                              }
                            }}
                            className="btn btn-reject"
                          >
                            Reject
                          </button>
                        </div>
                      )}

                      {app.status !== 'Pending' && (
                        <div className="app-review-info">
                          <p><strong>Reviewed By:</strong> {app.reviewedBy?.name || 'N/A'}</p>
                          <p><strong>Reviewed On:</strong> {app.reviewedDate ? new Date(app.reviewedDate).toLocaleString() : 'N/A'}</p>
                          {app.adminNotes && (
                            <p><strong>Admin Notes:</strong> {app.adminNotes}</p>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;

