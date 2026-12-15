'use strict';

const hemmaDocumentAssets = {
  pdf: ['pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs', 'z/XbAtvhBXJoK+yvYimnFuTCF6/2wTCDSIFD09/HtIfwFtvDKOMdAe5Z3wOChkmW'],
  pdfWorker: ['pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs', 'vbNBYP03jHFPlgtK4qSXtazEmGfmpTWlSsfq9OiU20MroW/Q9TbaEXiM7PpeWg+6'],
  ocr: ['tesseract.js@6.0.1/dist/tesseract.min.js', 'r1ru3tcf6FhnCFR4B7pIFG+BhFF9LlFtz/P1y4pblWn3AGs9y3lBx5SKLNf4+rED'],
  ocrWorker: ['tesseract.js@6.0.1/dist/worker.min.js', 'Xz8ctHtZgH/eWwOqd6igOU/kepnilz4dowW84REE2KL9DtDbxEnd/xxYhzBhNCzd'],
  ocrCore: ['tesseract.js-core@6.0.0/tesseract-core-lstm.wasm.js', 'lWCMZAMtmOXuoKarpaWpLArXiQPvYZg+0fqxA+vFgnwbHhJaHuJpK/DrhhbEPgVA'],
  swe: ['@tesseract.js-data/swe@1.0.0/4.0.0_best_int/swe.traineddata.gz', 'JNXFtLZnqcV+gO3m9cVbQ+fCplBZogVH+MGEklxcI5gLslfR7JEiYdhzoFEln5oA']
};

async function readHemmaDocument(file, signal, progress) {
  const scriptUrls = [];
  let ocr, pdf, pdfPort, documentLoad;
  const readAsset = async name => {
    const [path, hash] = hemmaDocumentAssets[name];
    const response = await fetch('https://cdn.jsdelivr.net/npm/' + path, {
      integrity: 'sha384-' + hash, credentials: 'omit', referrerPolicy: 'no-referrer', signal
    });
    if (!response.ok) throw Error('Asset unavailable');
    return response.arrayBuffer();
  };
  const scriptUrl = (...parts) => {
    const url = URL.createObjectURL(new Blob(parts,{type:'text/javascript'}));
    scriptUrls.push(url);
    return url;
  };
  const abort = () => {
    void ocr?.terminate();
    void documentLoad?.destroy().catch(() => {});
    pdfPort?.terminate();
  };
  signal.addEventListener('abort',abort,{once:true});
  async function recognize(image) {
    if (!ocr) {
      progress('Startar svensk textläsning…');
      const [library, core, worker, language] = await Promise.all(['ocr','ocrCore','ocrWorker','swe'].map(readAsset));
      signal.throwIfAborted();
      await new Promise((resolve,reject) => {
        const script = document.createElement('script');
        script.onload = () => { script.remove(); resolve(); };
        script.onerror = () => { script.remove(); reject(Error('OCR library unavailable')); };
        script.src = scriptUrl(library);
        document.head.append(script);
      });
      signal.throwIfAborted();
      const localLanguage = URL.createObjectURL(new Blob([language]));
      scriptUrls.push(localLanguage);
      const langPath = new URL('./hemma-ocr-data',location.href).href;
      // Serve verified language data to the worker using the standard Tesseract loader.
      const bootstrap = `{
        const fetchAsset = self.fetch.bind(self);
        self.fetch = (url, options) => fetchAsset(url === ${JSON.stringify(langPath + '/swe.traineddata.gz')}
          ? ${JSON.stringify(localLanguage)} : url, options);
      }\n`;
      ocr = await Tesseract.createWorker('swe',1,{
        workerPath:scriptUrl(bootstrap,core,'\n',worker), langPath, workerBlobURL:false, cacheMethod:'none'
      });
      signal.throwIfAborted();
    }
    const result = await ocr.recognize(image);
    signal.throwIfAborted();
    return result.data.text;
  }
  try {
    signal.throwIfAborted();
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      const url = URL.createObjectURL(file);
      try {
        const image = new Image();
        await new Promise((resolve,reject) => {
          image.onload = resolve;
          image.onerror = () => reject(Error('image-decode'));
          image.src = url;
        });
        signal.throwIfAborted();
        const scale = Math.min(1,2400 / Math.max(image.naturalWidth,image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1,Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1,Math.round(image.naturalHeight * scale));
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
        return (await recognize(canvas)).trim();
      } finally {
        URL.revokeObjectURL(url);
      }
    }
    const [library, worker, data] = await Promise.all([readAsset('pdf'),readAsset('pdfWorker'),file.arrayBuffer()]);
    pdf = await import(scriptUrl(library));
    signal.throwIfAborted();
    pdfPort = new Worker(scriptUrl(worker),{type:'module'});
    documentLoad = pdf.getDocument({
      data, worker: new pdf.PDFWorker({port:pdfPort}), isEvalSupported:false, enableXfa:false,
      useSystemFonts:true, maxImageSize:12000000
    });
    const doc = await documentLoad.promise;
    if (doc.numPages > 8) throw Error('page-limit');
    const pages = [];
    for (let number=1; number<=doc.numPages; number++) {
      signal.throwIfAborted();
      progress('Läser sida ' + number + ' av ' + doc.numPages + '…');
      const page = await doc.getPage(number);
      const content = await page.getTextContent();
      const pageText = content.items.map(item => (item.str || '') + (item.hasEOL ? '\n' : ' ')).join('').trim();
      if (pageText.length >= 30) {
        pages.push(pageText);
      } else {
        const size = page.getViewport({scale:1});
        const viewport = page.getViewport({scale:Math.min(3,2400 / Math.max(size.width,size.height))});
        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
        pages.push((await recognize(canvas)).trim() || pageText);
      }
      page.cleanup();
    }
    return pages.join('\n\n').trim();
  } finally {
    signal.removeEventListener('abort',abort);
    await ocr?.terminate();
    await documentLoad?.destroy().catch(() => {});
    pdfPort?.terminate();
    scriptUrls.forEach(url => URL.revokeObjectURL(url));
  }
}
