import os
import shutil
import numpy as np
from PIL import Image, ImageOps
import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator

print("Démarrage de la séance de rattrapage MUSCLÉE de l'IA...")

# 1. Configuration des chemins
dossier_erreurs = 'dataset_correction'
dossier_archives = 'archives_correction'
nom_modele = 'mon_ia_vetements.keras'

categories_ia = ['T-shirt/top', 'Pantalon', 'Pull', 'Robe', 'Manteau', 
                 'Sandale', 'Chemise', 'Basket', 'Sac', 'Bottine']

images_a_apprendre = []
vraies_etiquettes = []

# 2. Vérification du dossier principal
if not os.path.exists(dossier_erreurs):
    print(f"Le dossier {dossier_erreurs} n'existe pas encore. L'IA n'a pas fait d'erreurs !")
    exit()

# 3. Collecte et préparation des images corrigées
dossiers_a_visiter = []
if os.path.exists(os.path.join(dossier_erreurs, 'vetements')):
    dossiers_a_visiter.append((os.path.join(dossier_erreurs, 'vetements'), True))
dossiers_a_visiter.append((dossier_erreurs, False))

dossiers_visites = set()
for base_path, is_subpath in dossiers_a_visiter:
    if not os.path.exists(base_path):
        continue
    for categorie in os.listdir(base_path):
        chemin_dossier = os.path.join(base_path, categorie)
        if not os.path.isdir(chemin_dossier):
            continue
        # Éviter de visiter le sous-dossier 'vetements' ou 'cifar10' en tant que catégorie directe
        if categorie in ['vetements', 'cifar10', 'inconnu'] and not is_subpath:
            continue
            
        if categorie in categories_ia:
            index_label = categories_ia.index(categorie)
            
            for nom_fichier in os.listdir(chemin_dossier):
                chemin_image = os.path.join(chemin_dossier, nom_fichier)
                # Éviter les doublons
                if chemin_image in dossiers_visites:
                    continue
                dossiers_visites.add(chemin_image)
                
                try:
                    img = Image.open(chemin_image).convert('L')
                    img = ImageOps.invert(img)
                    img = img.resize((28, 28))
                    
                    tableau = np.array(img) / 255.0
                    images_a_apprendre.append(tableau)
                    vraies_etiquettes.append(index_label)
                except Exception as e:
                    print(f"Impossible de lire l'image {nom_fichier} : {e}")
        
        elif categorie == "Autre":
            print(f"Images 'Autre' détectées dans {chemin_dossier}. Conservées pour les archives.")

# 4. Vérification et Entraînement
if len(images_a_apprendre) == 0:
    print("Aucune image de vêtement à apprendre ! L'IA peut se reposer.")
else:
    X_train = np.array(images_a_apprendre).reshape(-1, 28, 28, 1)
    y_train = np.array(vraies_etiquettes)

    print(f"{len(images_a_apprendre)} nouvelles images trouvées. Chargement du cerveau...")
    modele = tf.keras.models.load_model(nom_modele)
    
    optimiseur_doux = tf.keras.optimizers.Adam(learning_rate=0.0001)
    modele.compile(optimizer=optimiseur_doux,
                  loss=tf.keras.losses.SparseCategoricalCrossentropy(from_logits=True),
                  metrics=['accuracy'])

    # --- NOUVEAUTÉ : LA DATA AUGMENTATION ---
    print("Préparation du générateur de Data Augmentation...")
    datagen = ImageDataGenerator(
        rotation_range=15,      # Tourne l'image aléatoirement jusqu'à 15 degrés
        width_shift_range=0.1,  # Décale l'image de 10% sur les côtés
        height_shift_range=0.1, # Décale l'image de 10% vers le haut/bas
        horizontal_flip=True,   # Autorise l'effet miroir (pratique pour les chaussures/T-shirts)
        fill_mode='nearest'     # Remplit les trous créés par la rotation
    )

    print("Début de l'apprentissage actif (avec variations)...")
    # On utilise datagen.flow() pour générer les images mutantes en direct !
    modele.fit(datagen.flow(X_train, y_train, batch_size=8), epochs=5)

    modele.save(nom_modele)
    print("Le modèle a été mis à jour et sauvegardé.")

# 5. Nettoyage et Archivage
print("\nArchivage des images...")
if not os.path.exists(dossier_archives):
    os.makedirs(dossier_archives)

for base_path, is_subpath in dossiers_a_visiter:
    if not os.path.exists(base_path):
        continue
    for categorie in os.listdir(base_path):
        chemin_source = os.path.join(base_path, categorie)
        if not os.path.isdir(chemin_source):
            continue
        if categorie in ['vetements', 'cifar10', 'inconnu'] and not is_subpath:
            continue
            
        # Déterminer la destination de l'archive
        if is_subpath:
            chemin_destination = os.path.join(dossier_archives, 'vetements', categorie)
        else:
            chemin_destination = os.path.join(dossier_archives, categorie)
            
        if not os.path.exists(chemin_destination):
            os.makedirs(chemin_destination, exist_ok=True)
            
        fichiers_deplaces = 0
        for nom_fichier in os.listdir(chemin_source):
            fichier_source = os.path.join(chemin_source, nom_fichier)
            fichier_dest = os.path.join(chemin_destination, nom_fichier)
            try:
                shutil.move(fichier_source, fichier_dest)
                fichiers_deplaces += 1
            except Exception as e:
                print(f"Erreur lors du déplacement de {nom_fichier} : {e}")
            
        print(f"-> {fichiers_deplaces} images archivées pour la catégorie '{categorie}' ({base_path}).")

print("\nOpération complètement terminée ! Ton dossier 'dataset_correction' est prêt.")