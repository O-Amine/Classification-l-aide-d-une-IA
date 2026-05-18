import os
from flask import Flask, request, jsonify, render_template
import numpy as np
from PIL import Image, ImageOps
import time
import tensorflow as tf

try:
    from rembg import remove
except ImportError:
    print("Attention: rembg n'est pas installé. Le détourage sera désactivé.")
    remove = None

app = Flask(__name__)

# ==========================================
# CHARGEMENT DES MODÈLES D'INTELLIGENCE ARTIFICIELLE
# ==========================================

# 1. Modèle Vêtements (Actuel)
try:
    modele_vetements = tf.keras.models.load_model('mon_ia_vetements.keras')
    print("✅ Modèle Vêtements chargé avec succès.")
except Exception as e:
    print(f"❌ Erreur lors du chargement de mon_ia_vetements.keras : {e}")
    modele_vetements = None

CLASSES_VETEMENTS = ['T-shirt/top', 'Pantalon', 'Pull', 'Robe', 'Manteau', 'Sandale', 'Chemise', 'Basket', 'Sac', 'Bottine']

# 2. Modèle Animaux & Véhicules (CIFAR-10)
try:
    modele_cifar10 = tf.keras.models.load_model('mon_ia_cifar10.keras')
    print("✅ Modèle CIFAR-10 chargé avec succès.")
except Exception as e:
    print(f"❌ Erreur lors du chargement de mon_ia_cifar10.keras : {e}")
    modele_cifar10 = None

CLASSES_CIFAR10 = ['Avion', 'Automobile', 'Oiseau', 'Chat', 'Cerf', 'Chien', 'Grenouille', 'Cheval', 'Bateau', 'Camion']


# ==========================================
# ROUTES DE NAVIGATION (PAGES HTML)
# ==========================================

@app.route('/')
def index():
    """Route pour le Hub (page d'accueil)."""
    return render_template('index.html')

@app.route('/vetements')
def page_vetements():
    """Route pour la page d'analyse des vêtements."""
    return render_template('vetements.html')

@app.route('/omniscient')
def page_omniscient():
    """Route pour la future page d'analyse globale."""
    return render_template('omniscient.html')

@app.route('/animaux')
def page_animaux():
    """Route pour la page d'analyse des animaux et véhicules."""
    return render_template('animaux.html')

@app.route('/profil')
def page_profil():
    """Route pour la page de profil utilisateur."""
    return render_template('profil.html')


# ==========================================
# ROUTES D'API (PRÉDICTIONS)
# ==========================================

@app.route('/predict_vetements', methods=['POST'])
def predict_vetements():
    """API pour prédire le type de vêtement à partir d'une image."""
    if modele_vetements is None:
        return jsonify({'message': 'Le modèle de vêtements n\'est pas chargé sur le serveur.', 'catégorie': None, 'confiance': 0}), 500

    if 'image' not in request.files:
        return jsonify({'message': 'Aucune image envoyée.', 'catégorie': None, 'confiance': 0}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'message': 'Aucune image sélectionnée.', 'catégorie': None, 'confiance': 0}), 400

    try:
        # PRÉTRAITEMENT STRICT SELON LE CAHIER DES CHARGES
        img = Image.open(file)
        
        # 0. Détourage (Suppression de l'arrière-plan)
        if remove is not None:
            try:
                img = remove(img)
                # Conversion RGBA en RGB avec fond blanc pour gérer la transparence
                # (Ainsi, l'inversion des couleurs plus bas transformera le fond blanc en noir)
                if img.mode == 'RGBA':
                    background = Image.new("RGB", img.size, (255, 255, 255))
                    background.paste(img, mask=img.split()[3])
                    img = background
            except Exception as e:
                print(f"Erreur lors du détourage (rembg) : {e}")
                # En cas d'erreur, on continue avec l'image originale non-détourée
                
        img = img.convert('L') # 1. Conversion en niveaux de gris (mode 'L')
        img = ImageOps.invert(img) # 2. Inversion des couleurs
        img = img.resize((28, 28)) # 3. Redimensionnement en 28x28 pixels
        
        img_array = np.array(img) / 255.0 # 4. Conversion en Numpy array et normalisation
        img_array = img_array.reshape(1, 28, 28, 1) # 5. Reshape
        
        # PRÉDICTION AVEC SOFTMAX (V2)
        predictions = modele_vetements.predict(img_array)
        probabilites = tf.nn.softmax(predictions[0]).numpy()
        confidence = float(np.max(probabilites) * 100)
        class_idx = np.argmax(probabilites)
        category = CLASSES_VETEMENTS[class_idx]
        
        # GESTION DU SEUIL DE CONFIANCE (< 75%)
        if confidence < 75.0:
            message = "Je ne suis pas sûr... Ceci est autre chose."
            final_category = "Inconnu"
        else:
            message = "Analyse réussie !"
            final_category = category
            
        return jsonify({
            'message': message,
            'catégorie': final_category,
            'confiance': round(confidence, 2)
        })
        
    except Exception as e:
        return jsonify({'message': f"Erreur de traitement : {str(e)}", 'catégorie': None, 'confiance': 0}), 500

@app.route('/predict_cifar10', methods=['POST'])
def predict_cifar10():
    """API pour prédire les animaux et véhicules avec CIFAR-10."""
    if modele_cifar10 is None:
        return jsonify({'message': 'Le modèle CIFAR-10 n\'est pas chargé sur le serveur.', 'catégorie': None, 'confiance': 0}), 500

    if 'image' not in request.files:
        return jsonify({'message': 'Aucune image envoyée.', 'catégorie': None, 'confiance': 0}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'message': 'Aucune image sélectionnée.', 'catégorie': None, 'confiance': 0}), 400

    try:
        # PRÉTRAITEMENT POUR CIFAR-10 (RGB, 32x32, pas de rembg)
        img = Image.open(file).convert('RGB')
        img = img.resize((32, 32))
        
        img_array = np.array(img) / 255.0
        img_array = img_array.reshape(1, 32, 32, 3)
        
        # PRÉDICTION AVEC SOFTMAX
        predictions = modele_cifar10.predict(img_array)
        probabilites = tf.nn.softmax(predictions[0]).numpy()
        confidence = float(np.max(probabilites) * 100)
        class_idx = np.argmax(probabilites)
        category = CLASSES_CIFAR10[class_idx]
        
        # GESTION DU SEUIL DE CONFIANCE (< 75%)
        if confidence < 75.0:
            message = "Je ne suis pas sûr... Ceci est autre chose."
            final_category = "Inconnu"
        else:
            message = "Analyse réussie !"
            final_category = category
            
        return jsonify({
            'message': message,
            'catégorie': final_category,
            'confiance': round(confidence, 2)
        })
        
    except Exception as e:
        return jsonify({'message': f"Erreur de traitement : {str(e)}", 'catégorie': None, 'confiance': 0}), 500

@app.route('/feedback', methods=['POST'])
def feedback():
    """API pour collecter les retours d'erreurs (Active Learning)."""
    if 'image' not in request.files or 'vraie_categorie' not in request.form or 'type_ia' not in request.form:
        return jsonify({'message': 'Données incomplètes.'}), 400
        
    file = request.files['image']
    vraie_categorie = request.form['vraie_categorie']
    type_ia = request.form['type_ia']
    
    if file.filename == '':
        return jsonify({'message': 'Aucune image.'}), 400
        
    # Sécuriser type_ia
    if type_ia not in ['vetements', 'cifar10']:
        type_ia = 'inconnu'
        
    try:
        # Création du dossier principal s'il n'existe pas
        base_dir = 'dataset_correction'
        
        # Création du dossier de la catégorie s'il n'existe pas
        safe_category = "".join([c if c.isalnum() else "_" for c in vraie_categorie])
        category_dir = os.path.join(base_dir, type_ia, safe_category)
        os.makedirs(category_dir, exist_ok=True)
        
        # Sauvegarde de l'image originale avec timestamp
        timestamp = int(time.time())
        # Récupération de l'extension d'origine ou par défaut .jpg
        ext = os.path.splitext(file.filename)[1]
        if not ext:
            ext = '.jpg'
        
        new_filename = f"{safe_category}_{timestamp}{ext}"
        filepath = os.path.join(category_dir, new_filename)
        
        file.save(filepath)
        
        return jsonify({'message': 'Merci pour votre aide !'})
        
    except Exception as e:
        return jsonify({'message': f"Erreur de sauvegarde : {str(e)}"}), 500


@app.route('/predict_all', methods=['POST'])
def predict_all():
    """API pour interroger tous les modèles chargés en parallèle et retourner leurs résultats."""
    if 'image' not in request.files:
        return jsonify({'message': 'Aucune image envoyée.', 'vetements': None, 'cifar10': None}), 400
    
    file = request.files['image']
    if file.filename == '':
        return jsonify({'message': 'Aucune image sélectionnée.', 'vetements': None, 'cifar10': None}), 400

    try:
        import io
        img_bytes = file.read()
        
        # 1. Prédiction Modèle Vêtements
        res_vetements = {'catégorie': 'Indisponible', 'confiance': 0, 'message': 'Modèle non chargé'}
        if modele_vetements is not None:
            try:
                img = Image.open(io.BytesIO(img_bytes))
                
                # Détourage (Suppression de l'arrière-plan)
                if remove is not None:
                    try:
                        img = remove(img)
                        if img.mode == 'RGBA':
                            background = Image.new("RGB", img.size, (255, 255, 255))
                            background.paste(img, mask=img.split()[3])
                            img = background
                    except Exception as e:
                        print(f"Erreur lors du détourage vêtements (rembg) : {e}")
                
                img = img.convert('L') # 1. Conversion en niveaux de gris (mode 'L')
                img = ImageOps.invert(img) # 2. Inversion des couleurs
                img = img.resize((28, 28)) # 3. Redimensionnement en 28x28 pixels
                
                img_array = np.array(img) / 255.0 # 4. Conversion en Numpy array et normalisation
                img_array = img_array.reshape(1, 28, 28, 1) # 5. Reshape
                
                predictions = modele_vetements.predict(img_array)
                probabilites = tf.nn.softmax(predictions[0]).numpy()
                confidence = float(np.max(probabilites) * 100)
                class_idx = np.argmax(probabilites)
                category = CLASSES_VETEMENTS[class_idx]
                
                if confidence < 75.0:
                    message = "Je ne suis pas sûr... Ceci est autre chose."
                    final_category = "Inconnu"
                else:
                    message = "Analyse réussie !"
                    final_category = category
                    
                res_vetements = {
                    'catégorie': final_category,
                    'confiance': round(confidence, 2),
                    'message': message
                }
            except Exception as e:
                res_vetements = {'catégorie': 'Erreur', 'confiance': 0, 'message': f"Erreur de traitement : {str(e)}"}

        # 2. Prédiction Modèle Animaux & Véhicules (CIFAR-10)
        res_cifar10 = {'catégorie': 'Indisponible', 'confiance': 0, 'message': 'Modèle non chargé'}
        if modele_cifar10 is not None:
            try:
                img = Image.open(io.BytesIO(img_bytes)).convert('RGB')
                img = img.resize((32, 32))
                
                img_array = np.array(img) / 255.0
                img_array = img_array.reshape(1, 32, 32, 3)
                
                predictions = modele_cifar10.predict(img_array)
                probabilites = tf.nn.softmax(predictions[0]).numpy()
                confidence = float(np.max(probabilites) * 100)
                class_idx = np.argmax(probabilites)
                category = CLASSES_CIFAR10[class_idx]
                
                if confidence < 75.0:
                    message = "Je ne suis pas sûr... Ceci est autre chose."
                    final_category = "Inconnu"
                else:
                    message = "Analyse réussie !"
                    final_category = category
                    
                res_cifar10 = {
                    'catégorie': final_category,
                    'confiance': round(confidence, 2),
                    'message': message
                }
            except Exception as e:
                res_cifar10 = {'catégorie': 'Erreur', 'confiance': 0, 'message': f"Erreur de traitement : {str(e)}"}

        return jsonify({
            'message': 'Analyse globale complétée.',
            'vetements': res_vetements,
            'cifar10': res_cifar10
        })

    except Exception as e:
        return jsonify({'message': f"Erreur de traitement global : {str(e)}", 'vetements': None, 'cifar10': None}), 500



if __name__ == '__main__':
    app.run(debug=True)
