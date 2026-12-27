import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  averageVoiceEmbeddings,
  captureVoiceSample,
  createVoiceEmbedding,
  deleteVoiceProfile,
  getVoiceProfile,
  saveVoiceProfile
} from '../../services/voiceRecognition';

const ENROLLMENT_SAMPLES = 3;

export default function VoiceEnrollment() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(() => getVoiceProfile(user?.id));
  const [consent, setConsent] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const handleEnroll = async () => {
    setEnrolling(true);
    setError('');
    const embeddings = [];
    try {
      for (let index = 0; index < ENROLLMENT_SAMPLES; index += 1) {
        setProgress(`Sample ${index + 1} of ${ENROLLMENT_SAMPLES}: speak naturally for about 5 seconds.`);
        const audio = await captureVoiceSample(5000, setProgress);
        setProgress(`Sample ${index + 1}: creating your local voice profile…`);
        embeddings.push(await createVoiceEmbedding(audio, (modelProgress) => {
          setProgress(modelProgress.message || `Downloading speaker model: ${modelProgress.percent ?? 0}%`);
        }));
      }
      const newProfile = {
        version: 1,
        embedding: averageVoiceEmbeddings(embeddings),
        enrolledAt: new Date().toISOString()
      };
      saveVoiceProfile(user.id, newProfile.embedding);
      setProfile(newProfile);
      setConsent(false);
      setProgress('Voice enrolled on this browser.');
    } catch (enrollmentError) {
      setError(enrollmentError.message || 'Voice enrollment failed.');
      setProgress('');
    } finally {
      setEnrolling(false);
    }
  };

  const handleDelete = () => {
    deleteVoiceProfile(user?.id);
    setProfile(null);
    setProgress('Voice profile removed from this browser.');
  };

  return (
    <section className="voice-profile-card" aria-labelledby="voice-profile-title">
      <div className="voice-profile-heading">
        <div>
          <p className="voice-section-eyebrow">SPEAKER CHECK</p>
          <h3 id="voice-profile-title">Your voice profile</h3>
        </div>
        <span className={`voice-profile-status ${profile ? 'is-enrolled' : ''}`}>
          {profile ? 'Enrolled on this browser' : 'Not enrolled'}
        </span>
      </div>
      <p className="voice-profile-description">
        AEGIS checks the speaker locally before transcription. Enrollment records three short samples. The voiceprint is saved in this browser's local storage and is not encrypted by AEGIS. Speaker and transcription models download from Hugging Face; your audio recordings stay in this browser and are discarded after processing.
      </p>

      {profile ? (
        <div className="voice-profile-actions">
          <span className="voice-local-note">Raw recordings are discarded after each check.</span>
          <button className="voice-remove-profile" onClick={handleDelete} disabled={enrolling}>
            Remove voice profile
          </button>
        </div>
      ) : (
        <>
          <label className="voice-consent-row">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} disabled={enrolling} />
            <span>I understand the voiceprint is stored in this browser without AEGIS encryption and is a convenience check, not account security.</span>
          </label>
          <button className="voice-enroll-button" onClick={handleEnroll} disabled={!consent || enrolling}>
            {enrolling ? 'Enrolling your voice…' : 'Enroll my voice'}
          </button>
        </>
      )}

      {progress && <p className="voice-enrollment-progress" role="status" aria-live="polite">{progress}</p>}
      {error && <p className="voice-enrollment-error" role="alert">{error}</p>}
    </section>
  );
}
