import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ResidentLayout from '../../components/resident/ResidentLayout';
import supabase from '../../lib/supabase';
import { generateRefNumber, CIVIL_STATUSES } from '../../utils/helpers';
import { useToast } from '../../components/ui/Toast';
import { Upload } from 'lucide-react';

const initForm = {
  first_name: '', last_name: '', middle_name: '', birthday: '', age: '',
  gender: '', civil_status: '', contact_number: '', birthplace: '',
  length_of_stay_years: '', length_of_stay_months: '',
  document_id: '', quantity: 1, purpose: '', id_image: null
};

export default function DocumentRequest() {
  const [form, setForm] = useState(initForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [imagePreview, setImagePreview] = useState(null);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    supabase.from('documents').select('*').order('category').then(({ data }) => {
      if (data) setDocuments(data);
    });
  }, []);

  const set = (field, val) => setForm(p => ({ ...p, [field]: val }));

  const handleBirthday = (val) => {
    set('birthday', val);
    if (val) {
      const age = Math.floor((new Date() - new Date(val)) / (365.25 * 24 * 60 * 60 * 1000));
      set('age', age);
    }
  };

  const validate = () => {
    const e = {};
    if (!form.first_name.trim()) e.first_name = 'Required';
    if (!form.last_name.trim()) e.last_name = 'Required';
    if (!form.birthday) e.birthday = 'Required';
    if (!form.gender) e.gender = 'Required';
    if (!form.civil_status) e.civil_status = 'Required';
    if (!form.contact_number.trim()) e.contact_number = 'Required';
    if (!form.birthplace.trim()) e.birthplace = 'Required';
    if (!form.document_id) e.document_id = 'Required';
    if (!form.purpose.trim()) e.purpose = 'Required';
    if (!form.quantity || form.quantity < 1) e.quantity = 'Min 1';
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
        const fileName = `doc_${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from('id_uploads').upload(fileName, form.id_image);
        if (!upErr) {
          const { data: urlData } = supabase.storage.from('id_uploads').getPublicUrl(fileName);
          id_image_url = urlData.publicUrl;
        }
      }

      // Find or create resident
      const { data: existing } = await supabase
        .from('resident_information')
        .select('resident_id')
        .ilike('first_name', form.first_name.trim())
        .ilike('last_name', form.last_name.trim())
        .single();

      let resident_id;
      if (existing) {
        resident_id = existing.resident_id;
      } else {
        const { data: newRes, error: rErr } = await supabase
          .from('resident_information')
          .insert([{
            first_name: form.first_name.trim(), last_name: form.last_name.trim(),
            middle_name: form.middle_name.trim() || null,
            birthday: form.birthday, age: parseInt(form.age),
            sex: form.gender, civil_status: form.civil_status,
            contact_number: form.contact_number, birthplace: form.birthplace,
            length_of_stay_years: parseInt(form.length_of_stay_years) || 0,
            length_of_stay_months: parseInt(form.length_of_stay_months) || 0,
          }])
          .select().single();
        if (rErr) throw rErr;
        resident_id = newRes.resident_id;
      }

      const docId = parseInt(form.document_id);
      const { data: docReq, error: drErr } = await supabase
        .from('document_request')
        .insert([{
          resident_id, document_id: docId,
          quantity: parseInt(form.quantity),
          purpose: form.purpose,
          status: 'Pending',
          date: new Date().toISOString().split('T')[0],
          id_image_url
        }])
        .select().single();
      if (drErr) throw drErr;

      const refNum = await generateRefNumber('DOC', 'document_reference_number', 'reference_number');
      await supabase.from('document_reference_number').insert([{
        request_id: docReq.request_id, reference_number: refNum
      }]);

      const selectedDoc = documents.find(d => d.document_id === docId);
      sessionStorage.setItem('brgy_ref', JSON.stringify({
        ref: refNum, type: 'document',
        name: `${form.first_name} ${form.last_name}`,
        document: selectedDoc?.document_name
      }));

      const fromAdmin = sessionStorage.getItem('brgy_from_admin');
      if (fromAdmin) { sessionStorage.removeItem('brgy_from_admin'); navigate('/admin/documents'); }
      else navigate('/confirmation');
    } catch (err) {
      toast('Submission failed. Please try again.', 'error');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Group documents by category
  const grouped = documents.reduce((acc, d) => {
    (acc[d.category] = acc[d.category] || []).push(d);
    return acc;
  }, {});

  const F = ({ label, required, error, children, span }) => (
    <div className="form-group" style={span ? { gridColumn: `span ${span}` } : {}}>
      <label className="form-label">{label}{required && <span className="required">*</span>}</label>
      {children}
      {error && <span className="form-error">{error}</span>}
    </div>
  );

  return (
    <ResidentLayout>
      <div className="resident-form-card">
        <div className="resident-form-card-header">
          <h2>Request a Document</h2>
          <p>Fill out the form below. You will be notified when your document is ready for pickup.</p>
        </div>
        <div className="resident-form-body">
          <form onSubmit={handleSubmit}>
            <h3 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 16, fontSize: 15 }}>Personal Information</h3>
            <div className="form-grid form-grid-3" style={{ marginBottom: 20 }}>
              <F label="First Name" required error={errors.first_name}>
                <input className={`form-control ${errors.first_name ? 'error' : ''}`}
                  value={form.first_name} onChange={e => set('first_name', e.target.value)} />
              </F>
              <F label="Last Name" required error={errors.last_name}>
                <input className={`form-control ${errors.last_name ? 'error' : ''}`}
                  value={form.last_name} onChange={e => set('last_name', e.target.value)} />
              </F>
              <F label="Middle Name">
                <input className="form-control" value={form.middle_name}
                  onChange={e => set('middle_name', e.target.value)} placeholder="Optional" />
              </F>
              <F label="Birthday" required error={errors.birthday}>
                <input type="date" className={`form-control ${errors.birthday ? 'error' : ''}`}
                  value={form.birthday} onChange={e => handleBirthday(e.target.value)}
                  max={new Date().toISOString().split('T')[0]} />
              </F>
              <F label="Age">
                <input type="number" className="form-control" value={form.age} readOnly
                  style={{ background: 'var(--gray-100)' }} />
              </F>
              <F label="Gender" required error={errors.gender}>
                <select className={`form-control ${errors.gender ? 'error' : ''}`}
                  value={form.gender} onChange={e => set('gender', e.target.value)}>
                  <option value="">Select...</option>
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                  <option value="O">Other</option>
                </select>
              </F>
              <F label="Civil Status" required error={errors.civil_status}>
                <select className={`form-control ${errors.civil_status ? 'error' : ''}`}
                  value={form.civil_status} onChange={e => set('civil_status', e.target.value)}>
                  <option value="">Select...</option>
                  {CIVIL_STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
              </F>
              <F label="Contact Number" required error={errors.contact_number}>
                <input className={`form-control ${errors.contact_number ? 'error' : ''}`}
                  value={form.contact_number} onChange={e => set('contact_number', e.target.value)}
                  placeholder="09XXXXXXXXX" maxLength={11} />
              </F>
              <F label="Birthplace" required error={errors.birthplace}>
                <input className={`form-control ${errors.birthplace ? 'error' : ''}`}
                  value={form.birthplace} onChange={e => set('birthplace', e.target.value)} />
              </F>
              <F label="Years of Stay">
                <input type="number" className="form-control" value={form.length_of_stay_years}
                  onChange={e => set('length_of_stay_years', e.target.value)} min="0" />
              </F>
              <F label="Months of Stay">
                <input type="number" className="form-control" value={form.length_of_stay_months}
                  onChange={e => set('length_of_stay_months', e.target.value)} min="0" max="11" />
              </F>
            </div>

            <div className="divider" />
            <h3 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 16, fontSize: 15 }}>Document Request</h3>
            <div className="form-grid form-grid-3" style={{ marginBottom: 20 }}>
              <F label="Kind of Certificate" required error={errors.document_id} span={2}>
                <select className={`form-control ${errors.document_id ? 'error' : ''}`}
                  value={form.document_id} onChange={e => set('document_id', e.target.value)}>
                  <option value="">Select document type...</option>
                  {Object.entries(grouped).map(([cat, docs]) => (
                    <optgroup key={cat} label={cat}>
                      {docs.map(d => (
                        <option key={d.document_id} value={d.document_id}>
                          {d.document_name} {d.price > 0 ? `(₱${d.price})` : '(Free)'}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </F>
              <F label="Quantity" required error={errors.quantity}>
                <input type="number" className={`form-control ${errors.quantity ? 'error' : ''}`}
                  value={form.quantity} onChange={e => set('quantity', e.target.value)} min="1" />
              </F>
              <F label="Purpose of Request" required error={errors.purpose} span={3}>
                <textarea className={`form-control ${errors.purpose ? 'error' : ''}`}
                  value={form.purpose} onChange={e => set('purpose', e.target.value)}
                  rows={3} placeholder="State the purpose of your document request..." />
              </F>
            </div>

            <div className="divider" />
            <h3 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 8, fontSize: 15 }}>Identity Verification</h3>
            <p style={{ color: 'var(--gray-500)', fontSize: 13, marginBottom: 16 }}>
              Upload a photo of your valid government-issued ID
            </p>
            <div style={{
              border: '2px dashed var(--gray-200)', borderRadius: 10,
              padding: 20, textAlign: 'center', cursor: 'pointer', marginBottom: 24
            }}
              onClick={() => document.getElementById('doc_id_image').click()}
            >
              {imagePreview
                ? <img src={imagePreview} alt="ID" style={{ maxHeight: 120, borderRadius: 6 }} />
                : <>
                  <Upload size={24} color="var(--gray-400)" style={{ marginBottom: 8 }} />
                  <p style={{ color: 'var(--gray-400)', fontSize: 13 }}>
                    Click to upload ID image<br /><span style={{ fontSize: 11 }}>JPG, PNG up to 5MB</span>
                  </p>
                </>
              }
              <input id="doc_id_image" type="file" accept="image/jpeg,image/png,image/jpg"
                style={{ display: 'none' }} onChange={handleImageChange} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
              <button type="button" className="btn btn-outline" onClick={() => setForm(initForm)}>Clear</button>
              <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                {loading ? <><span className="spinner" /> Submitting...</> : 'Submit Request'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ResidentLayout>
  );
}
