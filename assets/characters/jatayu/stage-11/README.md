# Jatayu — Stage 11: Materials and Eye Detail

Run Stage 1 first, then run `jatayu_stage11_materials_and_eye_detail.py`. Stage 10 feather refinement is optional but recommended.

Adds a procedural surface finish for chestnut/bronze feathers, ivory head plumage and amber horn beak; applies consistent materials to matching Jatayu meshes; adds small eye catchlights and subtle beak nostrils in a dedicated `JATAYU_STAGE_11_EYE_DETAILS` collection.

The script uses Blender shader nodes (Noise and Bump) for fine surface breakup. It is a look-development pass, not final scanned PBR texture work. Tune roughness, bump distance and lighting for the target renderer. Verify eye/nostril placement from front and side views before export.
