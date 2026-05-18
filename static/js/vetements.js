document.addEventListener('DOMContentLoaded', () => {
    const uploadZone = document.getElementById('uploadZone');
    const fileInput = document.getElementById('fileInput');
    const analysisPanel = document.getElementById('analysisPanel');
    const imagePreview = document.getElementById('imagePreview');
    const loader = document.getElementById('loader');
    const resultDisplay = document.getElementById('resultDisplay');
    const resultCategory = document.getElementById('resultCategory');
    const resultMessage = document.getElementById('resultMessage');
    const confidenceBar = document.getElementById('confidenceBar');
    const confidenceText = document.getElementById('confidenceText');
    const resetBtn = document.getElementById('resetBtn');
    
    // Feedback elements
    const feedbackArea = document.getElementById('feedbackArea');
    const btnTrue = document.getElementById('btnTrue');
    const btnFalse = document.getElementById('btnFalse');
    const correctionArea = document.getElementById('correctionArea');
    const correctCategory = document.getElementById('correctCategory');
    const btnSendCorrection = document.getElementById('btnSendCorrection');
    const feedbackMessage = document.getElementById('feedbackMessage');

    let currentFile = null;
    let currentPrediction = null;
    let currentConfidence = 0;

    // Click to open file dialog
    uploadZone.addEventListener('click', () => {
        fileInput.click();
    });

    // Drag and Drop Events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.add('drag-active');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        uploadZone.addEventListener(eventName, () => {
            uploadZone.classList.remove('drag-active');
        }, false);
    });

    uploadZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    });

    fileInput.addEventListener('change', function() {
        handleFiles(this.files);
    });

    function handleFiles(files) {
        if (files.length > 0) {
            const file = files[0];
            if (file.type.startsWith('image/')) {
                currentFile = file;
                previewAndUpload(file);
            } else {
                alert("Veuillez sélectionner une image valide.");
            }
        }
    }

    function previewAndUpload(file) {
        // Show Preview Panel
        uploadZone.style.display = 'none';
        analysisPanel.style.display = 'flex';
        resultDisplay.style.display = 'none';
        
        // Load Image Preview
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onloadend = function() {
            imagePreview.src = reader.result;
            
            // Start Upload Process
            uploadImage(file);
        }
    }

    async function uploadImage(file) {
        loader.style.display = 'flex';
        
        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await fetch('/predict_vetements', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();
            loader.style.display = 'none';
            displayResult(data);
            
        } catch (error) {
            console.error('Error:', error);
            loader.style.display = 'none';
            resultCategory.textContent = "Erreur";
            resultMessage.textContent = "Impossible de contacter le serveur d'IA.";
            resultDisplay.className = 'result-display status-error';
            resultDisplay.style.display = 'block';
        }
    }

    function displayResult(data) {
        resultDisplay.style.display = 'block';
        
        currentPrediction = data.catégorie || "Inconnu";
        resultCategory.textContent = currentPrediction;
        resultMessage.textContent = data.message;
        
        const confidence = data.confiance || 0;
        currentConfidence = confidence;
        confidenceText.textContent = `Confiance: ${confidence}%`;
        
        // Reset classes
        resultDisplay.className = 'result-display';
        
        // Apply logic from backend specifications
        if (confidence >= 75) {
            resultDisplay.classList.add('status-success');
        } else if (confidence > 0) {
            resultDisplay.classList.add('status-error'); // Red for doubt
        } else {
             resultDisplay.classList.add('status-warning'); // Error case
        }

        // Animate width
        setTimeout(() => {
            confidenceBar.style.width = `${confidence}%`;
        }, 50);

        // Reset and show feedback area if not a system error
        if (currentPrediction !== "Erreur") {
            feedbackArea.style.display = 'block';
            correctionArea.style.display = 'none';
            feedbackMessage.style.display = 'none';
            correctCategory.value = "";
        } else {
            feedbackArea.style.display = 'none';
        }
    }

    // Feedback Logic
    btnTrue.addEventListener('click', () => {
        if (currentConfidence >= 75 && currentPrediction !== "Inconnu") {
            // IA is confident and correct -> Do not pollute dataset
            document.getElementById('feedbackArea').style.display = 'none';
            feedbackMessage.textContent = "Merci pour la confirmation !";
            feedbackMessage.style.display = 'block';
        } else {
            // IA is doubtful OR was 'Autre' -> Save the image for active learning
            if (currentPrediction === "Inconnu") {
                sendFeedback("Autre");
            } else {
                sendFeedback(currentPrediction);
            }
        }
    });

    btnFalse.addEventListener('click', () => {
        correctionArea.style.display = 'flex';
        feedbackMessage.style.display = 'none';
    });

    btnSendCorrection.addEventListener('click', () => {
        const category = correctCategory.value;
        if (!category) {
            alert("Veuillez sélectionner la bonne catégorie dans la liste.");
            return;
        }
        sendFeedback(category);
    });

    async function sendFeedback(vraieCategorie) {
        if (!currentFile) return;

        const formData = new FormData();
        formData.append('image', currentFile);
        formData.append('vraie_categorie', vraieCategorie);
        formData.append('type_ia', 'vetements');

        try {
            const response = await fetch('/feedback', {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                correctionArea.style.display = 'none';
                feedbackMessage.style.display = 'block';
            } else {
                console.error('Failed to send feedback');
            }
        } catch (error) {
            console.error('Error sending feedback:', error);
        }
    }

    // Reset UI
    resetBtn.addEventListener('click', () => {
        fileInput.value = '';
        uploadZone.style.display = 'block';
        analysisPanel.style.display = 'none';
        confidenceBar.style.width = '0%';
        resultDisplay.className = 'result-display';
        feedbackArea.style.display = 'none';
        feedbackMessage.style.display = 'none';
        currentFile = null;
        currentPrediction = null;
        currentConfidence = 0;
    });
});
