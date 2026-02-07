/* scripts/logo-export.js
   Provides functions to export `assets/Logo.svg` as a PNG of a requested size.
*/
(function(){
  async function fetchSVGText(path){
    const res = await fetch(path);
    if(!res.ok) throw new Error('Failed to load SVG: '+res.status);
    return await res.text();
  }

  function svgTextToDataUrl(svgText){
    // Ensure proper encoding for non-ASCII
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
  }

  function downloadBlob(blob, filename){
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1500);
  }

  async function exportSVGAsPNG(svgPath, sizePx, filename){
    try{
      const svgText = await fetchSVGText(svgPath);
      const img = new Image();
      img.onload = function(){
        const canvas = document.createElement('canvas');
        canvas.width = sizePx;
        canvas.height = sizePx;
        const ctx = canvas.getContext('2d');
        // Fill with transparent background
        ctx.clearRect(0,0,canvas.width,canvas.height);
        // Draw the SVG image (it will scale to canvas)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function(blob){
          downloadBlob(blob, filename);
        }, 'image/png', 0.92);
      };
      img.onerror = function(e){ console.error('Failed to render SVG to image', e); };
      img.src = svgTextToDataUrl(svgText);
    }catch(err){
      console.error(err);
      alert('Logo export failed: '+err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', function(){
    const btn = document.getElementById('downloadLogo');
    const btnLarge = document.getElementById('downloadLogoLarge');
    if(btn){
      btn.addEventListener('click', ()=> exportSVGAsPNG('assets/Logo.svg', 1024, 'Logo-1024.png'));
    }
    if(btnLarge){
      btnLarge.addEventListener('click', ()=> exportSVGAsPNG('assets/Logo.svg', 2048, 'Logo-2048.png'));
    }
  });

  // Expose for debugging
  window.exportSVGAsPNG = exportSVGAsPNG;
})();
