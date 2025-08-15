import React, {useState} from 'react';

export default function App(){
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resultUrl, setResultUrl] = useState(null);

  const theme = {
    primary: '#0fb3a6', // teal
    bg: '#0b1220', // dark navy
    card: '#0f1724',
    accent: '#06b6d4'
  };

  function onFile(e){
    const f = e.target.files[0];
    if(!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResultUrl(null);
  }

  async function upload(){
    if(!file) return alert('Choose an image first');
    setLoading(true);
    const fd = new FormData();
    fd.append('image', file);

    try{
      const res = await fetch('http://localhost:4000/api/remove', {
        method: 'POST',
        body: fd
      });
      if(!res.ok) throw new Error('Server error');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setResultUrl(url);
    }catch(err){
      alert('Error: ' + err.message);
    }finally{
      setLoading(false);
    }
  }

  return (
    <div style={{background: theme.bg, minHeight: '100vh', color: 'white', fontFamily: 'Inter, system-ui'}}>
      <header style={{padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        <h1 style={{display:'flex', gap:10, alignItems:'center'}}>
          <span style={{width:10, height:10, background: theme.primary, borderRadius:4}}></span>
          <span style={{fontSize:20}}>AquaRemover <span style={{fontSize:12, background:'#0fb3a660', padding:'2px 8px', borderRadius:999}}>BETA</span></span>
        </h1>
        <nav style={{opacity:0.8}}>Local demo • React + Express + Python</nav>
      </header>

      <main style={{padding: 24, display:'flex', gap:24, justifyContent:'center'}}>
        <div style={{width:480, background: theme.card, padding:20, borderRadius:12, boxShadow:'0 6px 18px rgba(0,0,0,0.6)'}}>
          <h2 style={{margin:0}}>Upload image</h2>
          <p style={{opacity:0.8}}>Drop or choose an image with a simple watermark (white/black text or logo).</p>

          <input type="file" accept="image/*" onChange={onFile} style={{marginTop:12}} />

          {preview && (
            <div style={{marginTop:12}}>
              <img src={preview} alt="preview" style={{maxWidth:'100%', borderRadius:8}} />
            </div>
          )}

          <div style={{display:'flex', gap:12, marginTop:12}}>
            <button onClick={upload} disabled={loading} style={{flex:1, background: theme.primary, color:'#042023', padding:'10px 12px', borderRadius:8, border:'none', cursor:'pointer'}}>
              {loading ? 'Processing...' : 'Remove watermark'}
            </button>
            <button onClick={()=>{setFile(null); setPreview(null); setResultUrl(null)}} style={{padding:'10px 12px', borderRadius:8, border:'1px solid #1f2937', background:'transparent', color:'white'}}>Reset</button>
          </div>

          {resultUrl && (
            <div style={{marginTop:16}}>
              <h3 style={{margin:0}}>Result</h3>
              <img src={resultUrl} alt="result" style={{maxWidth:'100%', borderRadius:8, marginTop:8}} />
              <a href={resultUrl} download="result.png" style={{display:'inline-block', marginTop:8, padding:'8px 10px', background:theme.accent, color:'#042023', borderRadius:8}}>Download</a>
            </div>
          )}
        </div>

        <aside style={{width:360}}>
          <div style={{background: theme.card, padding:16, borderRadius:12}}>
            <h3 style={{marginTop:0}}>How it works</h3>
            <ol style={{opacity:0.9}}>
              <li>Upload image with watermark.</li>
              <li>Server attempts to detect watermark mask and uses inpainting.</li>
              <li>Download result and review — manual retouch may be necessary.</li>
            </ol>
            <p style={{fontSize:12, opacity:0.7}}>Note: automatic removal works best for simple, high-contrast marks. Complex or semi-transparent watermarks may need manual editing.</p>
          </div>
        </aside>
      </main>

      <footer style={{padding:20, textAlign:'center', opacity:0.7}}>AquaRemover • Local demo • Do not upload copyrighted images you don't own.</footer>
    </div>
  );
}
