document.addEventListener('DOMContentLoaded', () => {
    const uploadZone = document.getElementById('uploadZone');
    const fileInput = document.getElementById('fileInput');
    const analysisPanel = document.getElementById('analysisPanel');
    const imagePreview = document.getElementById('imagePreview');
    const loader = document.getElementById('loader');
    const resultDisplay = document.getElementById('resultDisplay');
    const resetBtn = document.getElementById('resetBtn');

    // Model elements - Vêtements
    const cardVetements = document.getElementById('cardVetements');
    const resultCategoryVetements = document.getElementById('resultCategoryVetements');
    const resultMessageVetements = document.getElementById('resultMessageVetements');
    const confidenceBarVetements = document.getElementById('confidenceBarVetements');
    const confidenceTextVetements = document.getElementById('confidenceTextVetements');
    const feedbackAreaVetements = document.getElementById('feedbackAreaVetements');
    const btnTrueVetements = document.getElementById('btnTrueVetements');
    const btnFalseVetements = document.getElementById('btnFalseVetements');
    const correctionAreaVetements = document.getElementById('correctionAreaVetements');
    const correctCategoryVetements = document.getElementById('correctCategoryVetements');
    const btnSendCorrectionVetements = document.getElementById('btnSendCorrectionVetements');
    const feedbackMessageVetements = document.getElementById('feedbackMessageVetements');

    // Model elements - CIFAR-10
    const cardCifar10 = document.getElementById('cardCifar10');
    const resultCategoryCifar10 = document.getElementById('resultCategoryCifar10');
    const resultMessageCifar10 = document.getElementById('resultMessageCifar10');
    const confidenceBarCifar10 = document.getElementById('confidenceBarCifar10');
    const confidenceTextCifar10 = document.getElementById('confidenceTextCifar10');
    const feedbackAreaCifar10 = document.getElementById('feedbackAreaCifar10');
    const btnTrueCifar10 = document.getElementById('btnTrueCifar10');
    const btnFalseCifar10 = document.getElementById('btnFalseCifar10');
    const correctionAreaCifar10 = document.getElementById('correctionAreaCifar10');
    const correctCategoryCifar10 = document.getElementById('correctCategoryCifar10');
    const btnSendCorrectionCifar10 = document.getElementById('btnSendCorrectionCifar10');
    const feedbackMessageCifar10 = document.getElementById('feedbackMessageCifar10');

    let currentFile = null;
    
    // Prediction states
    let predVetements = null;
    let confVetements = 0;
    let predCifar10 = null;
    let confCifar10 = 0;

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
            
            // Start real upload/prediction
            uploadImage(file);
        }
    }

    async function uploadImage(file) {
        loader.style.display = 'flex';
        
        const formData = new FormData();
        formData.append('image', file);

        try {
            const response = await fetch('/predict_all', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();
            loader.style.display = 'none';
            displayResults(data);
            
        } catch (error) {
            console.error('Error:', error);
            loader.style.display = 'none';
            
            // Set error states on cards
            resultCategoryVetements.textContent = "Erreur";
            resultMessageVetements.textContent = "Impossible de contacter le serveur d'IA.";
            cardVetements.className = "model-result-card status-error";
            
            resultCategoryCifar10.textContent = "Erreur";
            resultMessageCifar10.textContent = "Impossible de contacter le serveur d'IA.";
            cardCifar10.className = "model-result-card status-error";

            resultDisplay.style.display = 'block';
        }
    }

    function displayResults(data) {
        resultDisplay.style.display = 'block';
        
        // --- 1. DISPLAY VÊTEMENTS RESULTS ---
        const resVet = data.vetements || { catégorie: 'Erreur', confiance: 0, message: 'Erreur de traitement' };
        predVetements = resVet.catégorie || "Inconnu";
        confVetements = resVet.confiance || 0;
        
        resultCategoryVetements.textContent = predVetements;
        resultMessageVetements.textContent = resVet.message;
        confidenceTextVetements.textContent = `Confiance: ${confVetements}%`;
        
        // Set card colors according to confidence/status
        cardVetements.className = 'model-result-card';
        if (confVetements >= 75) {
            cardVetements.classList.add('status-success');
        } else if (confVetements > 0) {
            cardVetements.classList.add('status-error'); // Red for doubt/Uncertain
        } else {
            cardVetements.classList.add('status-warning');
        }
        
        // Animate width
        setTimeout(() => {
            confidenceBarVetements.style.width = `${confVetements}%`;
        }, 50);

        // Feedback block visibility
        if (predVetements !== "Erreur" && resVet.catégorie !== "Indisponible") {
            feedbackAreaVetements.style.display = 'block';
            correctionAreaVetements.style.display = 'none';
            feedbackMessageVetements.style.display = 'none';
            correctCategoryVetements.value = "";
        } else {
            feedbackAreaVetements.style.display = 'none';
        }

        // --- 2. DISPLAY CIFAR-10 RESULTS ---
        const resCif = data.cifar10 || { catégorie: 'Erreur', confiance: 0, message: 'Erreur de traitement' };
        predCifar10 = resCif.catégorie || "Inconnu";
        confCifar10 = resCif.confiance || 0;
        
        resultCategoryCifar10.textContent = predCifar10;
        resultMessageCifar10.textContent = resCif.message;
        confidenceTextCifar10.textContent = `Confiance: ${confCifar10}%`;
        
        cardCifar10.className = 'model-result-card';
        if (confCifar10 >= 75) {
            cardCifar10.classList.add('status-success');
        } else if (confCifar10 > 0) {
            cardCifar10.classList.add('status-error');
        } else {
            cardCifar10.classList.add('status-warning');
        }
        
        // Animate width
        setTimeout(() => {
            confidenceBarCifar10.style.width = `${confCifar10}%`;
        }, 50);

        // Feedback block visibility
        if (predCifar10 !== "Erreur" && resCif.catégorie !== "Indisponible") {
            feedbackAreaCifar10.style.display = 'block';
            correctionAreaCifar10.style.display = 'none';
            feedbackMessageCifar10.style.display = 'none';
            correctCategoryCifar10.value = "";
        } else {
            feedbackAreaCifar10.style.display = 'none';
        }
    }

    // ==========================================
    // FEEDBACK LOGIC - VÊTEMENTS
    // ==========================================
    btnTrueVetements.addEventListener('click', () => {
        if (confVetements >= 75 && predVetements !== "Inconnu") {
            feedbackAreaVetements.style.display = 'none';
            feedbackMessageVetements.textContent = "Merci pour la confirmation !";
            feedbackMessageVetements.style.display = 'block';
        } else {
            if (predVetements === "Inconnu") {
                sendFeedback("Autre", 'vetements', feedbackAreaVetements, correctionAreaVetements, feedbackMessageVetements);
            } else {
                sendFeedback(predVetements, 'vetements', feedbackAreaVetements, correctionAreaVetements, feedbackMessageVetements);
            }
        }
    });

    btnFalseVetements.addEventListener('click', () => {
        correctionAreaVetements.style.display = 'flex';
        feedbackMessageVetements.style.display = 'none';
    });

    btnSendCorrectionVetements.addEventListener('click', () => {
        const val = correctCategoryVetements.value;
        if (!val) {
            alert("Veuillez sélectionner la bonne catégorie.");
            return;
        }
        sendFeedback(val, 'vetements', feedbackAreaVetements, correctionAreaVetements, feedbackMessageVetements);
    });


    // ==========================================
    // FEEDBACK LOGIC - CIFAR-10
    // ==========================================
    btnTrueCifar10.addEventListener('click', () => {
        if (confCifar10 >= 75 && predCifar10 !== "Inconnu") {
            feedbackAreaCifar10.style.display = 'none';
            feedbackMessageCifar10.textContent = "Merci pour la confirmation !";
            feedbackMessageCifar10.style.display = 'block';
        } else {
            if (predCifar10 === "Inconnu") {
                sendFeedback("Autre", 'cifar10', feedbackAreaCifar10, correctionAreaCifar10, feedbackMessageCifar10);
            } else {
                sendFeedback(predCifar10, 'cifar10', feedbackAreaCifar10, correctionAreaCifar10, feedbackMessageCifar10);
            }
        }
    });

    btnFalseCifar10.addEventListener('click', () => {
        correctionAreaCifar10.style.display = 'flex';
        feedbackMessageCifar10.style.display = 'none';
    });

    btnSendCorrectionCifar10.addEventListener('click', () => {
        const val = correctCategoryCifar10.value;
        if (!val) {
            alert("Veuillez sélectionner la bonne catégorie.");
            return;
        }
        sendFeedback(val, 'cifar10', feedbackAreaCifar10, correctionAreaCifar10, feedbackMessageCifar10);
    });

    // Unified helper function to post feedback
    async function sendFeedback(vraieCategorie, typeIa, areaElem, correctElem, msgElem) {
        if (!currentFile) return;

        const formData = new FormData();
        formData.append('image', currentFile);
        formData.append('vraie_categorie', vraieCategorie);
        formData.append('type_ia', typeIa);

        try {
            const response = await fetch('/feedback', {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                correctElem.style.display = 'none';
                areaElem.style.display = 'none';
                msgElem.style.display = 'block';
                msgElem.textContent = "Merci pour votre aide !";
            } else {
                console.error('Failed to send feedback');
            }
        } catch (error) {
            console.error('Error sending feedback:', error);
        }
    }

    // ==========================================
    // RESET UI
    // ==========================================
    resetBtn.addEventListener('click', () => {
        fileInput.value = '';
        uploadZone.style.display = 'block';
        analysisPanel.style.display = 'none';
        
        // Reset garments
        confidenceBarVetements.style.width = '0%';
        cardVetements.className = 'model-result-card';
        feedbackAreaVetements.style.display = 'none';
        feedbackMessageVetements.style.display = 'none';
        
        // Reset cifar10
        confidenceBarCifar10.style.width = '0%';
        cardCifar10.className = 'model-result-card';
        feedbackAreaCifar10.style.display = 'none';
        feedbackMessageCifar10.style.display = 'none';

        currentFile = null;
        predVetements = null;
        confVetements = 0;
        predCifar10 = null;
        confCifar10 = 0;
    });
});
