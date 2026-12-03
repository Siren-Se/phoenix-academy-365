# Stage 1 — test stabilization

Root causes confirmed from source: academic transcript renders its body lazily on disclosure opening; search includes course title as keywords for each lecture and correctly returns all four published lectures. Tests now open the transcript, verify real published count, grade and navigation; search asserts unique results and exact-title ranking, and clicks the exact lecture instead of treating valid related results as duplicates. Browser test adds direct locked practice assertion. No production implementation or learner data changed. Full rerun required.
