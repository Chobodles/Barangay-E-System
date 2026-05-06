import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ResidentLayout from '../../components/resident/ResidentLayout';
import supabase from '../../lib/supabase';
import { generateRefNumber, COMPLAINT_TYPES, CIVIL_STATUSES } from '../../utils/helpers';
import { useToast } from '../../components/ui/Toast';
import { Upload } from 'lucide-react';

const initForm = {
  full_name: '', age: '', civil_status: '', address: '', occupation: '',
  petsa: '', oras: '', complaint_against: '', complaint_type: '',
  complaint_details: '', id_image: null
};

export default function BlotterFiling() {
  const [form, setForm] = useState(initForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const navigate = useNavigate();
  const toast = useToast();

  const set = (field, val) => setForm(p => ({ ...p, [field]: val }));

  const validate = () => {
    const e = {};
    if (!form.full_name.trim()) e.full_name = 'Required';
    if (!form.age || form.age < 1) e.age = 'Required';
    if (!form.civil_status) e.civil_status = 'Required';
    if (!form.address.trim()) e.address = 'Required';
    if (!form.petsa) e.petsa = 'Required';
    if (!form.oras) e.oras = 'Required';
    if (!form.complaint_against.trim()) e.complaint_against = 'Required';
    if (!form.complaint_type) e.complaint_type = 'Required';
    if (!form.complaint_details.trim()) e.complaint_details = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      toast('Only JPG/PNG images are accepted', 'error'); return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('Image must be under 5MB', 'error'); return;
    }
    set('id_image', file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      let id_image_url = null;
      if (form.id_image) {
        const ext = form.id_image.name.split('.').pop();
        const fileName = `blotter_${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('id_uploads').upload(fileName, form.id_image);
        if (!upErr) {
          const { data: urlData } = supabase.storage.from('id_uploads').getPublicUrl(fileName);
          id_image_url = urlData.publicUrl;
        }
      }

      const { data: blotterData, error: bErr } = await supabase
        .from('blotter')
        .insert([{
          full_name: form.full_name, age: parseInt(form.age),
          civil_status: form.civil_status, address: form.address,
          occupation: form.occupation, petsa: form.petsa, oras: form.oras,
          complaint_against: form.complaint_against,
          complaint_type: form.complaint_type,
          complaint_details: form.complaint_details,
          status: 'Pending', id_image_url,
          date_submitted: new Date().toISOString().split('T')[0]
        }])
        .select().single();
      if (bErr) throw bErr;

      const refNum = await generateRefNumber('BRGY', 'blotter_reference_number', 'reference_number');

      await supabase.from('blotter_reference_number').insert([{
        blotter_id: blotterData.blotter_id, reference_number: refNum
      }]);

      await supabase.from('blotter_details').insert([{ blotter_id: blotterData.blotter_id }]);

      sessionStorage.setItem('brgy_ref', JSON.stringify({
        ref: refNum, type: 'blotter', name: form.full_name
      }));
      navigate('/confirmation');
    } catch (err) {
      toast('Submission failed. Please try again.', 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const F = ({ label, required, error, children }) => (
    <div className="form-group">
      <label className="form-label">{label}{required && <span className="required">*</span>}</label>
      {children}
      {error && <span className="form-error">{error}</span>}
    </div>
  );

  return (
    <ResidentLayout>
      <div className="resident-form-card">
        <div className="resident-form-card-header">
          <h2>File a Blotter Report</h2>
          <p>All information submitted will be kept confidential and used for official barangay records only.</p>
        </div>
        <div className="resident-form-body">
          <form onSubmit={handleSubmit}>
            <h3 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 16, fontSize: 15 }}>Complainee Information</h3>
            <div className="form-grid form-grid-3" style={{ marginBottom: 20 }}>
              <F label="Full Name" required error={errors.full_name} style={{ gridColumn: '1 / -1' }}>
                <input className={`form-control ${errors.full_name ? 'error' : ''}`}
                  value={form.full_name} onChange={e => set('full_name', e.target.value)}
                  placeholder="Juan dela Cruz" />
              </F>
            </div>
            <div className="form-grid form-grid-3" style={{ marginBottom: 20 }}>
              <F label="Age" required error={errors.age}>
                <input type="number" className={`form-control ${errors.age ? 'error' : ''}`}
                  value={form.age} onChange={e => set('age', e.target.value)} min="1" max="150" />
              </F>
              <F label="Civil Status" required error={errors.civil_status}>
                <select className={`form-control ${errors.civil_status ? 'error' : ''}`}
                  value={form.civil_status} onChange={e => set('civil_status', e.target.value)}>
                  <option value="">Select...</option>
                  {CIVIL_STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </F>
              <F label="Occupation">
                <input className="form-control" value={form.occupation}
                  onChange={e => set('occupation', e.target.value)} placeholder="Optional" />
              </F>
            </div>
            <div className="form-grid" style={{ marginBottom: 20 }}>
              <F label="Address" required error={errors.address}>
                <input className={`form-control ${errors.address ? 'error' : ''}`}
                  value={form.address} onChange={e => set('address', e.target.value)}
                  placeholder="House No., Street, Barangay" />
              </F>
            </div>

            <div className="divider" />
            <h3 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 16, fontSize: 15 }}>Incident Details</h3>
            <div className="form-grid form-grid-2" style={{ marginBottom: 20 }}>
              <F label="Date of Incident" required error={errors.petsa}>
                <input type="date" className={`form-control ${errors.petsa ? 'error' : ''}`}
                  value={form.petsa} onChange={e => set('petsa', e.target.value)}
                  max={new Date().toISOString().split('T')[0]} />
              </F>
              <F label="Time of Incident" required error={errors.oras}>
                <input type="time" className={`form-control ${errors.oras ? 'error' : ''}`}
                  value={form.oras} onChange={e => set('oras', e.target.value)} />
              </F>
              <F label="Complaint Against" required error={errors.complaint_against}>
                <input className={`form-control ${errors.complaint_against ? 'error' : ''}`}
                  value={form.complaint_against} onChange={e => set('complaint_against', e.target.value)}
                  placeholder="Name of person / party" />
              </F>
              <F label="Complaint Type" required error={errors.complaint_type}>
                <select className={`form-control ${errors.complaint_type ? 'error' : ''}`}
                  value={form.complaint_type} onChange={e => set('complaint_type', e.target.value)}>
                  <option value="">Select type...</option>
                  {COMPLAINT_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </F>
            </div>
            <div className="form-grid" style={{ marginBottom: 20 }}>
              <F label="Complaint Details / Nature of Complaint" required error={errors.complaint_details}>
                <textarea className={`form-control ${errors.complaint_details ? 'error' : ''}`}
                  value={form.complaint_details} onChange={e => set('complaint_details', e.target.value)}
                  rows={4} placeholder="Describe the incident in detail..." />
              </F>
            </div>

            <div className="divider" />
            <h3 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 8, fontSize: 15 }}>Identity Verification</h3>
            <p style={{ color: 'var(--gray-500)', fontSize: 13, marginBottom: 16 }}>
              Upload a photo of your valid government-issued ID (Passport, PhilSys, SSS, UMID, etc.)
            </p>
            <div style={{
              border: '2px dashed var(--gray-200)', borderRadius: 10, padding: 20,
              textAlign: 'center', cursor: 'pointer', marginBottom: 24,
              transition: 'border-color 0.2s'
            }}
              onClick={() => document.getElementById('id_image_input').click()}
              onDragOver={e => e.preventDefault()}
            >
              {imagePreview ? (
                <img src={imagePreview} alt="ID Preview"
                  style={{ maxHeight: 120, borderRadius: 6, objectFit: 'contain' }} />
              ) : (
                <>
                  <Upload size={24} color="var(--gray-400)" style={{ marginBottom: 8 }} />
                  <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>
                    Click to upload or drag & drop your ID image<br />
                    <span style={{ fontSize: 11 }}>JPG, PNG up to 5MB</span>
                  </p>
                </>
              )}
              <input id="id_image_input" type="file" accept="image/jpeg,image/png,image/jpg"
                style={{ display: 'none' }} onChange={handleImageChange} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button type="button" className="btn btn-outline"
                onClick={() => setForm(initForm)}>Clear Form</button>
              <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                {loading ? <><span className="spinner" /> Submitting...</> : 'Submit Blotter Report'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ResidentLayout>
  );
}
