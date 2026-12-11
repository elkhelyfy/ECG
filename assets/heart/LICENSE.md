# heart.glb — source et licence / source and licence

## Source

- **Base de données / Database:** BodyParts3D (release 4.0, PART-OF tree, polygon reduction 99 %)
- **Auteur / Author:** The Database Center for Life Science (DBCLS), Research Organization of Information and Systems, Japan
- **Page de téléchargement / Download page:** https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- **Fichier source / Source file:** https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip (downloaded 2026-12-11)
- **Licence de la base / Database licence page:** https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html (licence updated 2025-02-25)
- **Référence / Reference:** Mitsuhashi N, Fujieda K, Tamura T, Kawamoto S, Takagi T, Okubo K. *BodyParts3D: 3D structure database for anatomical concepts.* Nucleic Acids Res. 2009;37(Database issue):D782-5. PMID: 18835852

## Licence

**Creative Commons Attribution 4.0 International (CC BY 4.0)**
https://creativecommons.org/licenses/by/4.0/ — legal code: https://creativecommons.org/licenses/by/4.0/legalcode

Reuse, modification and redistribution (including commercial use) are allowed provided the attribution below is shown and changes are indicated.

## Attribution à afficher / Required attribution

Exact credit line required by the licensor (keep it verbatim):

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Français (à afficher dans l'application) :

> Modèle 3D du cœur : BodyParts3D, © The Database Center for Life Science, licence CC Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/deed.fr). Modèle modifié : conversion en glTF, sélection et regroupement des structures cardiaques, recentrage et mise à l'échelle.

English:

> 3D heart model: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/). Modified: converted to glTF, cardiac structures selected and grouped, recentred and rescaled.

## Modifications

1. Selected 121 element meshes (Wavefront OBJ, `FJxxxx.obj`) that make up the heart, great vessels, coronary arteries and cardiac veins in the PART-OF tree (FMA concepts 7088 heart, 3736/3768/3784 aorta, 8612 pulmonary trunk, 4720 SVC, 10951 IVC, 49911/49913/49914/49916 pulmonary veins, 50039/50040 coronary arteries, 50308 coronary sinus tree).
2. Merged those elements into 20 named meshes (see list below). Atrial cavity meshes (FJ2424, FJ2425) dropped because they sit inside the atrial wall meshes.
3. Cut vessel tails: descending aorta (FJ3427) kept above z = 1190 mm, inferior vena cava (FJ3441) kept above z = 1165 mm (cut ends flattened); the abdominal IVC segment (FJ3659), intrapulmonary pulmonary-vein branches and descending thoracic aorta (FJ1931) were not included.
4. Converted from millimetres in BodyParts3D body coordinates to glTF: centred on the bounding-box centre, uniformly scaled ×0.01315 (largest extent = 2 units), axes remapped to x = patient's left, y = superior, z = anterior.
5. Recomputed smooth vertex normals; added simple flat-colour PBR materials. No simplification, no Draco/meshopt compression.

Built with glTF-Transform 4.5.1 (MIT).

## Meshes

| mesh | structure | BodyParts3D elements |
|---|---|---|
| left_ventricle | left ventricle (cavity cast — BodyParts3D has no separate ventricular myocardium surface) | FJ2422 |
| right_ventricle | right ventricle (cavity cast) | FJ2423 |
| left_atrium | wall of left atrium incl. left auricle | FJ2438 |
| right_atrium | wall of right atrium | FJ2439 |
| aorta | ascending aorta + aortic arch | FJ3413, FJ3411 |
| descending_aorta | upper descending (thoracic) aorta, cut | FJ3427 |
| pulmonary_trunk | pulmonary trunk | FJ2966 |
| superior_vena_cava | superior vena cava | FJ3645 |
| inferior_vena_cava | inferior vena cava (short stub) | FJ3441 |
| pulmonary_veins | 4 pulmonary veins (extrapulmonary parts) | FJ3040, FJ3020, FJ2944, FJ2950, FJ2955, FJ2925, FJ2933 |
| coronary_artery_right | right coronary artery and branches (incl. posterior interventricular) | 29 elements |
| coronary_artery_left_main_lad | left main + anterior interventricular (LAD) + diagonals | 19 elements |
| coronary_artery_left_circumflex | circumflex branch | 6 elements |
| cardiac_veins | coronary sinus, great/middle/small cardiac veins, marginal veins, posterior vein of LV | 34 elements |
| aortic_valve | 3 aortic cusps | FJ2426, FJ2431, FJ2435 |
| pulmonary_valve | 3 pulmonary cusps | FJ2417, FJ2427, FJ2434 |
| mitral_valve | anterior and posterior leaflets | FJ2420, FJ2432 |
| tricuspid_valve | anterior, posterior, septal leaflets | FJ2421, FJ2433, FJ2436 |
| papillary_muscles_left | LV papillary muscles | FJ2418, FJ2429 |
| papillary_muscles_right | RV papillary muscles | FJ2419, FJ2430, FJ2437 |
