# patient.glb / electrodes.json — source et licence / source and licence

## Source

- **Base de données / Database:** BodyParts3D (release 4.0, PART-OF tree, polygon reduction 99 %)
- **Auteur / Author:** The Database Center for Life Science (DBCLS), Research Organization of Information and Systems, Japan
- **Page de téléchargement / Download page:** https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- **Fichier source / Source file:** https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_BP3D_4.0_obj_99.zip (the same archive as `assets/heart/heart.glb`, downloaded 2026-12-11)
- **Licence de la base / Database licence page:** https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html
- **Référence / Reference:** Mitsuhashi N, Fujieda K, Tamura T, Kawamoto S, Takagi T, Okubo K. *BodyParts3D: 3D structure database for anatomical concepts.* Nucleic Acids Res. 2009;37(Database issue):D782-5. PMID: 18835852

Every mesh in `patient.glb` comes from BodyParts3D, including the body surface (FMA7163 *skin*, element FJ2810). No MakeHuman or other third-party geometry is used.

## Licence

**Creative Commons Attribution 4.0 International (CC BY 4.0)**
https://creativecommons.org/licenses/by/4.0/ — legal code: https://creativecommons.org/licenses/by/4.0/legalcode

Reuse, modification and redistribution (including commercial use) are allowed if the attribution below is shown and the changes are indicated.

## Attribution à afficher / Required attribution

Exact credit line required by the licensor (keep it verbatim):

> BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Français (à afficher dans l'application) :

> Modèle 3D du patient (peau, côtes, sternum, clavicules, rachis) : BodyParts3D, © The Database Center for Life Science, licence CC Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/deed.fr). Modèle modifié : surface externe de la peau isolée, structures regroupées, maillages simplifiés, conversion en glTF, recentrage et mise à l'échelle ; positions des électrodes calculées à partir de l'anatomie.

English:

> 3D patient model (skin, ribs, sternum, clavicles, spine): BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International (https://creativecommons.org/licenses/by/4.0/). Modified: outer skin surface extracted, structures grouped, meshes simplified, converted to glTF, recentred and rescaled; electrode positions computed from the anatomy.

## Repère / Frame

The same frame as `assets/heart/heart.glb`, so `heart.glb` placed at the origin sits in the chest:
scene = ((X − 22.33765) · s, (Z − 1241.045) · s, −(Y + 110.8014) · s), with BodyParts3D millimetre coordinates (X = patient's left, Y = posterior, Z = superior) and s = 2 / 152.09 = 0.0131501 (1 scene unit = 76.04 mm).
+x = patient's left, +y = superior, +z = anterior.

## Modifications

1. **Skin (FJ2810):** in BodyParts3D the skin is a closed shell about 2 mm thick, with an outer and an inner surface. Only the outer surface was kept: triangles visible from at least one of 170 outside orthographic view directions, 109,277 of 203,382 triangles, area 1.78 m². The 4 small openings left behind (around the eyes and in the genital region) were closed with fan triangulation. The mesh was then simplified with meshoptimizer to 70,000 triangles.
2. **Ribs:** left and right ribs 1–12 (24 elements: FJ3225–FJ3236, FJ3330–FJ3332, FJ3334, FJ3336, FJ3338, FJ3340, FJ3342, FJ3344, FJ3346–FJ3348) merged into one mesh, simplified to 30 %.
3. **Costal cartilages:** left and right costal cartilages 1–7 (FJ3239, FJ3242, FJ3245, FJ3248, FJ3251, FJ3254, FJ3255, FJ3333, FJ3335, FJ3337, FJ3339, FJ3341, FJ3343, FJ3345) merged, simplified to 30 %. BodyParts3D has no separate costal cartilages 8–10.
4. **Sternum:** manubrium FJ3290, body FJ3178 and xiphoid process FJ3153 merged, simplified to 40 %.
5. **Clavicles:** FJ3237 (left) and FJ3362 (right) merged, simplified to 50 %.
6. **Spine:** thoracic vertebrae T1–T12 (FJ3158, FJ3160, FJ3163, FJ3166, FJ3169, FJ3171, FJ3173, FJ3174, FJ3175, FJ3154, FJ3155, FJ3156) merged, simplified to 20 %.
7. All parts were converted to the heart.glb frame (see above), with smooth vertex normals recomputed and simple PBR colour materials added. The skin material is translucent (alpha 0.4, BLEND). The file is plain glTF 2.0 binary, with no Draco or meshopt compression.
8. **electrodes.json** is derived data, computed from BodyParts3D bone and skin geometry (see the method below).

Built with glTF-Transform 4.5.1 (MIT) and meshoptimizer (MIT).

## Meshes

| mesh | triangles | vertices |
|---|---|---|
| skin | 70,000 | 35,002 |
| ribs | 51,228 | 25,662 |
| costal_cartilages | 4,566 | 2,311 |
| sternum | 3,240 | 1,617 |
| clavicles | 1,160 | 584 |
| spine | 5,618 | 2,809 |

## Méthode des électrodes / Electrode method (summary)

- **Intercostal spaces:** found from the individually labelled BodyParts3D costal cartilages. ICS n is the midpoint between the lower edge of cartilage n and the upper edge of cartilage n+1, in a 15 mm strip next to the sternal border. Cross-check: the 2nd costal cartilage meets the sternum 5 mm from the manubrium–body junction (the sternal angle).
- **V1 / V2:** 4th ICS, about 5 mm outside the right and left edges of the sternum, projected forward onto the skin.
- **V4:** 5th ICS (between ribs 5 and 6, anterior part) on the left midclavicular line, which runs vertically through the midpoint of the left clavicle.
- **V3:** halfway between V2 and V4, on the skin.
- **V5 / V6:** at the same height as V4, on the anterior and mid-axillary lines. These lines come from the axillary folds, the arm–trunk notches of the skin cross-section at the top of the arm–chest contact.
- **Limb leads:** R and L are on the front (inner) side of the distal forearm, about 2.3 cm above the distal ends of the radius and ulna. F and N are on the inner side of the lower leg, about 4.5 cm above the medial malleolus (tibia).
- Each site is placed on the skin and offset by 0.01 along the outward skin normal.

**Caveat — V6:** the BodyParts3D body stands with the arms pressed against the chest, and the arm and trunk skin are fused from the armpit down over about 15 cm. The mid-axillary line at the V4 level is therefore under the arm. V6 sits on a reconstructed chest wall beneath the arm (`"underArm": true` in electrodes.json) and is only visible through a translucent skin.
