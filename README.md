# Classification d'Images et Apprentissage Actif à l'aide d'une IA

## Description et Contexte

Ce projet est un travail d'apprentissage personnel réalisé par un étudiant. Son objectif est de comprendre concrètement le fonctionnement de l'Intelligence Artificielle en créant, de bout en bout, une application de reconnaissance d'images connectée à une boucle d'amélioration continue.

Développée sous forme de preuve de concept (Proof of Concept) avec des ressources matérielles limitées, cette application permet d'expérimenter :
1. L'entraînement de réseaux de neurones (du début à la fin).
2. Le déploiement des modèles au sein d'une interface web interactive.
3. La correction collaborative des erreurs pour perfectionner l'IA.

---

## Architecture Technique

Le projet s'appuie sur une application web développée avec Flask qui assure le service de plusieurs modèles en même temps (Multi-Model Serving).

Il intègre une boucle d'apprentissage actif (Active Learning) codée entièrement à la main (de zéro). Lorsqu'un utilisateur signale une erreur de prédiction sur l'interface, l'image est enregistrée localement dans un dossier de correction afin de constituer un jeu de données pour réentraîner et améliorer le modèle de vêtements au fil du temps.

---

## Les Modèles et Capacités de Détection

L'application utilise deux modèles de réseaux de neurones distincts pour analyser les images.

### 1. Modèle Vêtements
Ce modèle identifie les articles de garde-robe. Pour l'aider à se concentrer sur le vêtement, un prétraitement applique un détourage automatique (suppression de l'arrière-plan de l'image).

Liste des 10 classes détectées :
- T-shirt / top
- Pantalon
- Pull
- Robe
- Manteau
- Sandale
- Chemise
- Basket
- Sac
- Bottine

### 2. Modèle Animaux et Véhicules
Ce modèle reconnaît des éléments du quotidien (animaux de compagnie, animaux sauvages et moyens de transport standard).

Liste des 10 classes détectées :
- Avion
- Automobile
- Oiseau
- Chat
- Cerf
- Chien
- Grenouille
- Cheval
- Bateau
- Camion

---

## Limitations

En tant que projet d'initiation et d'apprentissage, l'application présente des limites connues :

- **Risque d'erreurs de prédiction** : L'IA ne possède pas une fiabilité professionnelle et se trompe régulièrement sur des cas ambigus.
- **Entraînement sur datasets simplifiés** : Les modèles ont été entraînés sur des bases de données académiques (Fashion MNIST et CIFAR-10) contenant des images très petites et simplifiées pour faciliter l'apprentissage.
- **Sensibilité aux conditions de prise de vue** : L'IA performe beaucoup mieux sur des photos "propres" (avec un sujet bien centré, un bon éclairage et sans éléments perturbateurs en arrière-plan).

---

## Structure du Projet

- `app.py` : Serveur Flask gérant l'application web et les prédictions des modèles.
- `rattrapage.py` : Script de réentraînement pour appliquer l'apprentissage actif (fine-tuning et data augmentation).
- `mon_ia_vetements.keras` : Le modèle entraîné pour reconnaître les vêtements.
- `mon_ia_cifar10.keras` : Le modèle entraîné pour reconnaître les animaux et véhicules.
- `dataset_correction/` : Dossier contenant les images corrigées par l'utilisateur (créé automatiquement).
- `archives_correction/` : Dossier d'archivage des images après réentraînement (créé automatiquement).
- `templates/` & `static/` : Interface HTML, styles CSS et scripts de l'application.

---

## Installation et Lancement

### 1. Installer les bibliothèques requises
```bash
pip install flask tensorflow pillow numpy
```

*(Optionnel - Recommandé pour activer le détourage automatique des vêtements) :*
```bash
pip install rembg
```

### 2. Lancer l'application web
Exécutez la commande suivante :
```bash
python app.py
```
Ouvrez ensuite votre navigateur à l'adresse : `http://127.0.0.1:5000/`

### 3. Lancer le réentraînement (Apprentissage Actif)
Une fois que vous avez soumis des corrections d'images depuis l'interface web, exécutez le script pour mettre à jour le modèle de vêtements :
```bash
python rattrapage.py
```
