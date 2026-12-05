# Locked Physics AI Output Format (Do Not Change Unless Explicitly Requested)

This format is locked for `PhysicsAiService.java` and `physics-page.component.ts`:

1. **Textbook Line-by-Line Structure (ចុះបន្ទាត់តាមជួរនីមួយៗ)**
   Every calculation step's `expression` must use `\n` newlines:
   ```text
   យើងមាន : <general formula or vector relation>
   តែ : <condition, if any>
   នោះ : <derived formula>
   ដោយ : <given values / សម្មតិកម្ម with SI units>
   គេបាន : <substituted numbers>
            = <intermediate calculation> = <result with SI unit>
   ដូចនេះ : <restated question> គឺ <final answer with SI unit>
   ```
2. **Conceptual / Theory Questions**:
   Answer clearly in Khmer using proper physics principles and conclude with `ដូចនេះ : <direct answer>`.
3. **Solve All Visible Problems**:
   Every numbered problem and sub-question (`១.`, `២.ក`, `២.ខ`, ...) in an uploaded image must be solved in `steps`, with all full answers listed in `finalValue` separated by `\n` (never abbreviated with `...`).
4. **Khmer Spelling & Physics Symbols**:
   Preserve Grade 12 Physics symbols/subscripts (`Φ`, `φ_i`, `φ_v`, `μ_0`, `μ_r`, `λ`, `ω`, `τ`, `ρ`, `Ω`, `v_rms`, `E_L`, `E_C`, `E_LC`, `P_e1`, `P_e2`, `Q_C`, `Q_h`, etc.), vector over-arrows (`.phys-vec`), and `<sup>`/`<sub>` formatting.
5. **Separate API Keys**:
   Physics uses `PHYSICS_GEMINI_API_KEY` (never mix with Math's `GEMINI_API_KEY`).
6. **Model & Token Settings**:
   Uses `gemini-3.5-flash` (`temperature: 0.1`, `maxOutputTokens: 32768`) with automatic retry on `503`/`429` so multi-problem Khmer worksheets are read accurately without JSON truncation.
