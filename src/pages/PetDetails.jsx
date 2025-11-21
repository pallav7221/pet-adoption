import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getPetById, createApplication } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './PetDetails.css';

const PetDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [pet, setPet] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [applicationData, setApplicationData] = useState({
    message: '',
    experience: '',
    livingSpace: 'House',
    hasOtherPets: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [applicationSuccess, setApplicationSuccess] = useState(false);

  useEffect(() => {
    fetchPet();
  }, [id]);

  const fetchPet = async () => {
    try {
      const { data } = await getPetById(id);
      setPet(data);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch pet details');
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setApplicationData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    
    if (!user) {
      navigate('/login');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await createApplication({
        petId: pet._id,
        ...applicationData,
      });
      setApplicationSuccess(true);
      setShowApplicationForm(false);
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit application');
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading pet details...</div>;
  }

  if (error && !pet) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <div className="pet-details">
      <div className="container">
        {applicationSuccess && (
          <div className="success-message">
            Application submitted successfully! Redirecting to dashboard...
          </div>
        )}

        {error && <div className="error-message">{error}</div>}

        <div className="pet-details-content">
          <div className="pet-image-section">
            <img src={pet.image} alt={pet.name} className="pet-detail-image" />
          </div>

          <div className="pet-info-section">
            <h1>{pet.name}</h1>
            <div className="pet-status">
              <span className={`status-badge status-${pet.status.toLowerCase()}`}>
                {pet.status}
              </span>
            </div>

            <div className="pet-attributes">
              <div className="attribute">
                <strong>Species:</strong> {pet.species}
              </div>
              <div className="attribute">
                <strong>Breed:</strong> {pet.breed}
              </div>
              <div className="attribute">
                <strong>Age:</strong> {pet.age} years
              </div>
              <div className="attribute">
                <strong>Gender:</strong> {pet.gender}
              </div>
              <div className="attribute">
                <strong>Size:</strong> {pet.size}
              </div>
              <div className="attribute">
                <strong>Color:</strong> {pet.color}
              </div>
              <div className="attribute">
                <strong>Vaccinated:</strong> {pet.vaccinated ? 'Yes' : 'No'}
              </div>
              <div className="attribute">
                <strong>Neutered/Spayed:</strong> {pet.neutered ? 'Yes' : 'No'}
              </div>
            </div>

            <div className="pet-description">
              <h2>About {pet.name}</h2>
              <p>{pet.description}</p>
            </div>

            <div className="pet-medical">
              <h3>Medical History</h3>
              <p>{pet.medicalHistory}</p>
            </div>

            {pet.status === 'Available' && (
              <div className="adoption-section">
                {!showApplicationForm ? (
                  <button
                    onClick={() => {
                      if (!user) {
                        navigate('/login');
                      } else {
                        setShowApplicationForm(true);
                      }
                    }}
                    className="btn btn-adopt"
                  >
                    Apply to Adopt
                  </button>
                ) : (
                  <form onSubmit={handleSubmitApplication} className="application-form">
                    <h3>Adoption Application</h3>
                    
                    <div className="form-group">
                      <label>Why do you want to adopt {pet.name}?</label>
                      <textarea
                        name="message"
                        value={applicationData.message}
                        onChange={handleInputChange}
                        required
                        rows="4"
                        placeholder="Tell us why you'd be a great match..."
                      />
                    </div>

                    <div className="form-group">
                      <label>Pet Experience</label>
                      <textarea
                        name="experience"
                        value={applicationData.experience}
                        onChange={handleInputChange}
                        rows="3"
                        placeholder="Describe your experience with pets..."
                      />
                    </div>

                    <div className="form-group">
                      <label>Living Space</label>
                      <select
                        name="livingSpace"
                        value={applicationData.livingSpace}
                        onChange={handleInputChange}
                        required
                      >
                        <option value="Apartment">Apartment</option>
                        <option value="House">House</option>
                        <option value="Farm">Farm</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="form-group checkbox-group">
                      <label>
                        <input
                          type="checkbox"
                          name="hasOtherPets"
                          checked={applicationData.hasOtherPets}
                          onChange={handleInputChange}
                        />
                        I have other pets at home
                      </label>
                    </div>

                    <div className="form-actions">
                      <button
                        type="submit"
                        className="btn btn-submit"
                        disabled={submitting}
                      >
                        {submitting ? 'Submitting...' : 'Submit Application'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowApplicationForm(false)}
                        className="btn btn-cancel"
                        disabled={submitting}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {pet.status === 'Pending' && (
              <div className="info-message">
                This pet has pending adoption applications.
              </div>
            )}

            {pet.status === 'Adopted' && (
              <div className="info-message">
                This pet has been adopted and is no longer available.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PetDetails;

