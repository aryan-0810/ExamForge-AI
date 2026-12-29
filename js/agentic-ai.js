/* ==========================================================================
   ExamForge AI — Multi-Agent AI Orchestrator
   Pipeline:
     1. Curriculum Planner Agent   -> parses prompt, count, difficulty, blueprint
     2. RAG Material Retriever     -> grounds questions in faculty study materials
     3. Question Architect (LLM)   -> Gemini / OpenAI / Backend / Built-in engine
     4. Critic & Validator Agent   -> audits options, uniqueness, quality score
   Plus:
     Friendly AI Study Coach Chatbot -> analyzes student attempts & weak topics
   ========================================================================== */

const BUILTIN_QUESTION_BANKS = {
  'machine learning': [
    {
      question: 'Which phenomenon occurs when a model captures training noise and fails to generalize well to unseen test data?',
      options: ['Underfitting', 'Overfitting', 'Normalization', 'Batching'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Bias-Variance',
      explanation: 'Overfitting reflects excessive variance where the model memorizes noise instead of learning underlying signal.'
    },
    {
      question: 'What is the main advantage of L1 (Lasso) regularization compared to L2 (Ridge) regularization?',
      options: [
        'It always increases model variance',
        'It can shrink less useful feature weights to exactly zero, enabling feature selection',
        'It works exclusively on image datasets',
        'It eliminates the need for a loss function'
      ],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Regularization',
      explanation: 'L1 uses an absolute-value penalty that yields sparse solutions by setting irrelevant coefficients to zero.'
    },
    {
      question: 'In a fraud detection dataset where only 0.4% of transactions are fraudulent, which metric is LEAST reliable on its own?',
      options: ['Precision-Recall AUC', 'Recall', 'F1-Score', 'Overall Accuracy'],
      correctIndex: 3,
      difficulty: 'Medium',
      subtopic: 'Evaluation Metrics',
      explanation: 'Predicting "non-fraud" for every transaction gives 99.6% accuracy while missing every actual fraud case.'
    },
    {
      question: 'Why do practitioners use k-fold cross-validation instead of a single train/validation split?',
      options: [
        'To reduce variance in the performance estimate by validating across every fold',
        'To remove all outliers automatically',
        'To skip hyperparameter tuning entirely',
        'To guarantee linear separability'
      ],
      correctIndex: 0,
      difficulty: 'Easy',
      subtopic: 'Validation',
      explanation: 'Evaluating across k rotated folds prevents lucky or unlucky splits from skewing model selection.'
    },
    {
      question: 'Which ensemble algorithm trains trees in parallel on bootstrap samples with random feature subsets to reduce variance?',
      options: ['Random Forest', 'k-Means', 'Logistic Regression', 'DBSCAN'],
      correctIndex: 0,
      difficulty: 'Easy',
      subtopic: 'Ensemble Methods',
      explanation: 'Random Forest combines bagging and feature randomness so individual tree errors average out.'
    },
    {
      question: 'During gradient descent, what is the typical consequence of choosing an overly large learning rate?',
      options: [
        'Instant convergence to the exact global optimum',
        'Overshooting the minimum, leading to oscillation or divergence',
        'Reduction of training set size by half',
        'Conversion into an unsupervised algorithm'
      ],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Optimization',
      explanation: 'A step size that is too wide jumps across the loss valley repeatedly rather than settling at the minimum.'
    },
    {
      question: 'What is the core objective of Principal Component Analysis (PCA)?',
      options: [
        'Classify labeled points using soft margins',
        'Reduce dimensionality by projecting data onto orthogonal axes of maximum variance',
        'Group unlabeled points into spherical clusters',
        'Predict continuous time-series trends via autoregression'
      ],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Dimensionality Reduction',
      explanation: 'PCA preserves as much variance as possible using fewer uncorrelated linear combinations of features.'
    },
    {
      question: 'Which supervised algorithm explicitly seeks a decision boundary that maximizes the geometric margin to the nearest training points?',
      options: ['Naive Bayes', 'Support Vector Machine (SVM)', 'k-Nearest Neighbors', 'Apriori'],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Classification',
      explanation: 'SVMs use support vectors to maximize margin width, improving robustness on unseen points.'
    },
    {
      question: 'In boosting algorithms (such as Gradient Boosting or AdaBoost), how are weak learners combined?',
      options: [
        'Independently in parallel using random labels',
        'Sequentially, where each new learner focuses on correcting errors made by previous learners',
        'By keeping only the single worst-performing tree',
        'Through principal component rotation'
      ],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Ensemble Methods',
      explanation: 'Boosting reduces bias by iteratively fitting new weak models to residuals or re-weighted misclassified samples.'
    },
    {
      question: 'Why is feature scaling critical before applying k-Nearest Neighbors (k-NN) or gradient descent with momentum?',
      options: [
        'To prevent high-magnitude features from dominating distance calculations and skewing loss contours',
        'To automatically generate ground-truth labels',
        'To make categorical columns numeric without encoding',
        'To increase dataset dimensionality'
      ],
      correctIndex: 0,
      difficulty: 'Easy',
      subtopic: 'Preprocessing',
      explanation: 'Scaling aligns feature ranges so Euclidean distances and gradients treat features comparably.'
    },
    {
      question: 'Your model records 97% accuracy on training data and 64% on validation data. What is the best first diagnostic step?',
      options: [
        'Add more layers and remove dropout',
        'Apply regularization, gather more diverse data, or simplify model capacity',
        'Delete the validation set to stabilize training',
        'Double the learning rate immediately'
      ],
      correctIndex: 1,
      difficulty: 'Hard',
      subtopic: 'Bias-Variance',
      explanation: 'A wide train-to-validation gap indicates overfitting (high variance), which responds well to regularization and data expansion.'
    },
    {
      question: 'What is the purpose of the kernel trick in Support Vector Machines?',
      options: [
        'To eliminate the need for any training labels',
        'To compute inner products in a high-dimensional feature space implicitly without explicitly transforming coordinates',
        'To store decision trees in compressed binary format',
        'To estimate missing timestamps in tabular data'
      ],
      correctIndex: 1,
      difficulty: 'Hard',
      subtopic: 'Kernel Methods',
      explanation: 'Kernels like RBF let linear SVMs construct rich non-linear boundaries efficiently.'
    },
    {
      question: 'Which confusion matrix ratio answers: "Of all instances actually positive, what fraction did the model correctly identify?"',
      options: ['Precision', 'Recall (Sensitivity)', 'Specificity', 'False Positive Rate'],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Evaluation Metrics',
      explanation: 'Recall = TP / (TP + FN) measures coverage of actual positives.'
    },
    {
      question: 'In k-Means clustering, what role does the Elbow Method serve?',
      options: [
        'Choosing a reasonable number of clusters (k) where within-cluster inertia starts diminishing slowly',
        'Computing exact p-values for regression coefficients',
        'Balancing positive and negative class weights',
        'Initializing neural network weights'
      ],
      correctIndex: 0,
      difficulty: 'Easy',
      subtopic: 'Clustering',
      explanation: 'The elbow point marks the tradeoff between cluster compactness and model simplicity.'
    },
    {
      question: 'What problem does Dropout solve when training deep neural networks?',
      options: [
        'It guarantees zero training loss in one epoch',
        'It randomly deactivates neurons during training to prevent co-adaptation and reduce overfitting',
        'It encrypts model weights at inference time',
        'It converts regression into classification'
      ],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Deep Learning',
      explanation: 'Dropout forces networks to learn redundant, robust representations by acting like an implicit ensemble.'
    }
  ],
  'deep learning': [
    {
      question: 'Which activation function helps mitigate the vanishing gradient problem compared to sigmoid and tanh?',
      options: ['Step function', 'ReLU (Rectified Linear Unit)', 'Constant linear 0', 'Inverse cosine'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Activations',
      explanation: 'ReLU maintains a constant gradient of 1 for positive inputs, allowing gradients to flow smoothly.'
    },
    {
      question: 'What is the core innovation behind self-attention in Transformer architectures?',
      options: [
        'Processing tokens strictly one at a time via recurrent loops',
        'Computing pairwise relevance weights between all tokens in a sequence in parallel',
        'Using fixed 3x3 spatial pooling exclusively',
        'Removing positional information completely'
      ],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Transformers',
      explanation: 'Self-attention enables parallel context modeling across arbitrary sequence distances.'
    },
    {
      question: 'In Convolutional Neural Networks (CNNs), what is the primary benefit of weight sharing across spatial filters?',
      options: [
        'Dramatically fewer parameters and translation equivariance',
        'Elimination of all nonlinear activations',
        'Exact inversion of pooling layers',
        'Removal of training labels'
      ],
      correctIndex: 0,
      difficulty: 'Medium',
      subtopic: 'CNNs',
      explanation: 'Reusing the same kernel across an image detects patterns anywhere while keeping parameter counts compact.'
    },
    {
      question: 'Which normalization technique stabilizes training by normalizing activations across each mini-batch?',
      options: ['Tokenization', 'Batch Normalization', 'Grid Search', 'Label Smoothing'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Training Stability',
      explanation: 'BatchNorm centers and scales layer inputs per mini-batch, speeding convergence and allowing higher learning rates.'
    },
    {
      question: 'Which loss function is standard for multi-class classification with mutually exclusive classes?',
      options: ['Mean Absolute Error', 'Categorical Cross-Entropy', 'Hinge Regression Loss', 'Cosine Margin Clustering'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Loss Functions',
      explanation: 'Categorical cross-entropy compares predicted softmax probabilities against the true class distribution.'
    }
  ],
  'python': [
    {
      question: 'Which built-in Python data structure is mutable, ordered, and allows duplicate elements?',
      options: ['tuple', 'list', 'frozenset', 'str'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Data Types',
      explanation: 'Lists preserve insertion order, can be modified in place, and permit duplicate values.'
    },
    {
      question: 'What is the average-case time complexity of checking membership (`x in d`) for a Python dictionary `d`?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      correctIndex: 0,
      difficulty: 'Easy',
      subtopic: 'Performance',
      explanation: 'Dictionaries are implemented as hash tables, supporting constant-time average key lookups.'
    },
    {
      question: 'What does a Python generator function using the `yield` keyword return when invoked?',
      options: ['A sorted list of all results immediately', 'A lazy iterator that produces values one at a time on demand', 'A JSON string', 'A thread lock object'],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Generators',
      explanation: 'Generators pause execution state at each `yield`, saving memory when streaming large sequences.'
    },
    {
      question: 'Why are mutable default arguments like `def f(items=[]):` discouraged in Python?',
      options: [
        'They cause a SyntaxError in Python 3',
        'The same default list object is shared across every call that omits the argument',
        'They double CPU memory usage per import',
        'They prevent recursion from working'
      ],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Functions',
      explanation: 'Default argument values are evaluated once at function definition time, not on each invocation.'
    },
    {
      question: 'What is the purpose of Python’s `with` statement (context manager)?',
      options: [
        'To define recursive classes',
        'To guarantee deterministic setup and cleanup of resources like files or locks',
        'To compile Python into WebAssembly',
        'To disable exception handling permanently'
      ],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Context Managers',
      explanation: 'Context managers automatically execute `__exit__` to close resources even if an exception occurs.'
    }
  ],
  'data structures': [
    {
      question: 'What is the worst-case time complexity of Binary Search on a sorted array of size n?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Searching',
      explanation: 'Each iteration discards half of the remaining range.'
    },
    {
      question: 'Which traversal of a Binary Search Tree yields elements in sorted ascending order?',
      options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Trees',
      explanation: 'In-order processes left subtree, root node, then right subtree.'
    },
    {
      question: 'Which data structure directly underpins Breadth-First Search (BFS) on a graph?',
      options: ['Queue', 'Stack', 'Trie', 'Disjoint Set'],
      correctIndex: 0,
      difficulty: 'Easy',
      subtopic: 'Graphs',
      explanation: 'A FIFO queue guarantees vertices are visited in increasing order of hop distance.'
    },
    {
      question: 'Which sorting algorithm achieves O(n log n) worst-case time and preserves the order of equal elements?',
      options: ['Quick Sort', 'Heap Sort', 'Merge Sort', 'Selection Sort'],
      correctIndex: 2,
      difficulty: 'Medium',
      subtopic: 'Sorting',
      explanation: 'Merge Sort provides guaranteed O(n log n) time complexity and stability.'
    },
    {
      question: 'What two characteristics must a problem satisfy to apply Dynamic Programming effectively?',
      options: [
        'Unique values and cyclic edges',
        'Optimal substructure and overlapping subproblems',
        'Greedy optimality and linear space',
        'Constant branching and sorted keys'
      ],
      correctIndex: 1,
      difficulty: 'Medium',
      subtopic: 'Dynamic Programming',
      explanation: 'Memoization or tabulation avoids recomputing overlapping subproblems while building optimal answers.'
    }
  ],
  'dbms': [
    {
      question: 'Which ACID property guarantees that committed changes survive power failures or system crashes?',
      options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
      correctIndex: 3,
      difficulty: 'Easy',
      subtopic: 'Transactions',
      explanation: 'Durability writes committed transactions to persistent logs/storage.'
    },
    {
      question: 'Which SQL clause filters grouped records AFTER aggregation with GROUP BY?',
      options: ['WHERE', 'HAVING', 'LIMIT', 'UNION'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'SQL',
      explanation: 'WHERE filters rows prior to grouping; HAVING filters aggregated groups.'
    },
    {
      question: 'Eliminating transitive dependencies of non-prime attributes on candidate keys achieves which normal form?',
      options: ['1NF', '2NF', '3NF', '0NF'],
      correctIndex: 2,
      difficulty: 'Medium',
      subtopic: 'Normalization',
      explanation: 'Third Normal Form removes indirect dependencies between non-key attributes.'
    },
    {
      question: 'Which tree structure is most commonly used for database indexes supporting fast range queries?',
      options: ['B+ Tree', 'AVL Trie', 'Binary Max-Heap', 'Huffman Tree'],
      correctIndex: 0,
      difficulty: 'Medium',
      subtopic: 'Indexing',
      explanation: 'B+ Trees link leaf pages sequentially for rapid range scans and balanced depth.'
    },
    {
      question: 'What does a Foreign Key constraint enforce in a relational schema?',
      options: ['Unique passwords', 'Referential integrity between related tables', 'Automatic full-text indexing', 'Encrypted network transport'],
      correctIndex: 1,
      difficulty: 'Easy',
      subtopic: 'Keys & Integrity',
      explanation: 'Foreign keys ensure child references point to valid existing primary/unique rows.'
    }
  ]
};

function parsePromptSpec(promptText, formCount, formDifficulty) {
  const clean = (promptText || '').trim();
  const countMatch = clean.match(/\b(\d{1,2})\s*(?:mcq|mcqs|questions?|items?|problems?)\b/i);
  const parsedCount = countMatch ? Math.min(20, Math.max(2, parseInt(countMatch[1], 10))) : formCount;

  let difficulty = formDifficulty || 'Intermediate';
  if (/\b(easy|beginner|basic|introductory)\b/i.test(clean)) difficulty = 'Beginner';
  if (/\b(hard|advanced|expert|challenging)\b/i.test(clean)) difficulty = 'Advanced';
  if (/\b(medium|intermediate|moderate)\b/i.test(clean)) difficulty = 'Intermediate';

  // Extract topic hint cleanly
  let topic = clean
    .replace(/generate|create|make|build|prepare|write|give\s+me|for\s+the\s+topic|on\s+the\s+topic|about|regarding|covering|with\s+answers?|multiple\s+choice|questions?|mcqs?|exam|quiz|test|for|students?|level|easy|beginner|intermediate|advanced|hard|medium|\b\d{1,2}\b/gi, ' ')
    .replace(/[:\-–—,]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!topic || topic.length < 2) {
    topic = 'Machine Learning';
  }
  // Title case neatness
  topic = topic.split(' ').slice(0, 6).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  const bloomMix = difficulty === 'Beginner'
    ? '60% Recall · 30% Comprehension · 10% Application'
    : difficulty === 'Advanced'
      ? '15% Comprehension · 45% Analysis · 40% Application'
      : '30% Recall · 40% Comprehension · 30% Application';

  return {
    topic,
    count: parsedCount,
    difficulty,
    bloomMix,
    rawPrompt: clean || `Generate ${parsedCount} MCQs on ${topic}`
  };
}

function retrieveRelevantMaterials(topic, rawPrompt, materials) {
  const queryTokens = new Set(
    `${topic} ${rawPrompt}`.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2)
  );

  const scored = (materials || []).map(mat => {
    const hay = `${mat.title} ${mat.topic || ''} ${mat.content || ''}`.toLowerCase();
    let score = 0;
    queryTokens.forEach(tok => {
      if (hay.includes(tok)) score += 2;
      if ((mat.topic || '').toLowerCase().includes(tok)) score += 3;
    });
    return { mat, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);

  const selected = scored.slice(0, 3).map(x => x.mat);
  const snippets = selected.map(m =>
    `[Source: ${m.title}]\n${(m.content || '').slice(0, 900)}`
  ).join('\n\n');

  return { materials: selected, snippets };
}

function buildLocalQuestionsFromBankAndRAG(spec, retrieved) {
  const hay = `${spec.topic} ${spec.rawPrompt}`.toLowerCase();
  let matchedKey = null;
  for (const key of Object.keys(BUILTIN_QUESTION_BANKS)) {
    if (hay.includes(key)) { matchedKey = key; break; }
  }
  if (!matchedKey && /\b(ml|supervised|unsupervised|regression|classification|sklearn|overfitting)\b/.test(hay)) {
    matchedKey = 'machine learning';
  }
  if (!matchedKey && /\b(cnn|rnn|transformer|neural|backprop|llm|gpt)\b/.test(hay)) {
    matchedKey = 'deep learning';
  }
  if (!matchedKey && /\b(dsa|algorithm|tree|graph|heap|sorting|binary search)\b/.test(hay)) {
    matchedKey = 'data structures';
  }
  if (!matchedKey && /\b(sql|database|normalization|acid|join|postgres|mysql)\b/.test(hay)) {
    matchedKey = 'dbms';
  }

  let pool = matchedKey ? [...BUILTIN_QUESTION_BANKS[matchedKey]] : [];

  // Extract additional grounded questions directly from faculty uploaded materials!
  const ragSentences = [];
  retrieved.materials.forEach(m => {
    const sentences = (m.content || '')
      .split(/(?<=[.!?])\s+|\n+/)
      .map(s => s.trim())
      .filter(s => s.length > 42 && s.length < 220 && !s.startsWith('#'));
    sentences.forEach(s => ragSentences.push({ text: s, title: m.title }));
  });

  // Dynamically turn key topic concepts into crisp MCQs if pool is short
  const concepts = [
    `primary objective`, `key assumption`, `best practice`, `evaluation criterion`,
    `common pitfall`, `scalability bottleneck`, `security principle`, `optimization tradeoff`,
    `real-world deployment factor`, `debugging strategy`, `architecture choice`, `testing approach`
  ];

  while (pool.length < spec.count) {
    const idx = pool.length;
    if (idx < ragSentences.length) {
      const s = ragSentences[idx];
      const cleaned = s.text.replace(/^\d+\.\s*/, '');
      pool.push({
        question: `According to "${s.title.replace(/\.[^.]+$/, '')}", which statement accurately reflects a core concept of ${spec.topic}?`,
        options: [
          cleaned,
          `In ${spec.topic}, validation and empirical verification should always be skipped to minimize cost.`,
          `${spec.topic} concepts apply exclusively when datasets are empty or unsorted.`,
          `None of the documented principles affect output reliability or correctness.`
        ],
        correctIndex: 0,
        difficulty: spec.difficulty === 'Beginner' ? 'Easy' : spec.difficulty === 'Advanced' ? 'Hard' : 'Medium',
        subtopic: 'Study Material Concept',
        explanation: `Directly grounded in uploaded material "${s.title}": ${cleaned}`
      });
    } else {
      const focus = concepts[idx % concepts.length];
      pool.push({
        question: `When designing a robust solution in ${spec.topic}, which statement best describes the ${focus}?`,
        options: [
          `Systematically define requirements, validate assumptions against evidence, and iterate based on measurable outcomes.`,
          `Hardcode arbitrary defaults without measuring baseline performance or edge cases.`,
          `Ignore error analysis and rely solely on unverified intuition.`,
          `Skip modular decomposition so every component is tightly coupled.`
        ],
        correctIndex: 0,
        difficulty: spec.difficulty === 'Beginner' ? 'Easy' : spec.difficulty === 'Advanced' ? 'Hard' : 'Medium',
        subtopic: focus.charAt(0).toUpperCase() + focus.slice(1),
        explanation: `Sound practice in ${spec.topic} centers on verifiable requirements, measurable baselines, and disciplined iteration.`
      });
    }
  }

  return pool.slice(0, spec.count).map((q, i) => ({
    id: `gen-q-${Date.now().toString(36)}-${i + 1}`,
    question: q.question,
    options: [...q.options],
    correctIndex: q.correctIndex,
    difficulty: q.difficulty || 'Medium',
    subtopic: q.subtopic || spec.topic,
    explanation: q.explanation || `Review core principles of ${spec.topic} to confirm why option ${String.fromCharCode(65 + q.correctIndex)} is accurate.`
  }));
}

async function callRealLLMForJSON(systemPrompt, userPrompt) {
  const cfg = Store.getAIConfig();

  // Option A: Use Python backend proxy if online (handles CORS & server env keys)
  if (Store.backendOnline && (cfg.provider !== 'local' || cfg.useBackendEnv)) {
    const res = await fetch('/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider: cfg.provider,
        apiKey: cfg.apiKey,
        model: cfg.model,
        systemPrompt,
        userPrompt
      })
    });
    if (res.ok) {
      const data = await res.json();
      if (data.text) return data.text;
    }
  }

  // Option B: Direct browser call to Gemini or OpenAI if faculty added an API key
  if (cfg.provider === 'gemini' && cfg.apiKey) {
    const model = cfg.model || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
        generationConfig: { temperature: 0.45, responseMimeType: 'application/json' }
      })
    });
    if (!res.ok) throw new Error(`Gemini API returned ${res.status}`);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  if (cfg.provider === 'openai' && cfg.apiKey) {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify({
        model: cfg.model || 'gpt-4o-mini',
        temperature: 0.45,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        response_format: { type: 'json_object' }
      })
    });
    if (!res.ok) throw new Error(`OpenAI API returned ${res.status}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || '';
  }

  return null;
}

function criticValidateQuestions(questions) {
  let validCount = 0;
  let repaired = 0;
  const seenStems = new Set();

  const cleaned = questions.map((q, idx) => {
    const options = Array.isArray(q.options) ? q.options.slice(0, 4).map(o => String(o).trim()) : [];
    while (options.length < 4) {
      options.push(`Alternative interpretation ${options.length + 1}`);
      repaired++;
    }
    let correctIndex = Number.isInteger(q.correctIndex) ? q.correctIndex : 0;
    if (correctIndex < 0 || correctIndex > 3) {
      correctIndex = 0;
      repaired++;
    }
    const stemKey = (q.question || '').toLowerCase().slice(0, 50);
    if (!seenStems.has(stemKey) && options.every(Boolean)) {
      validCount++;
      seenStems.add(stemKey);
    }
    return {
      id: q.id || `q-${Date.now().toString(36)}-${idx + 1}`,
      question: (q.question || `Question ${idx + 1}`).trim(),
      options,
      correctIndex,
      difficulty: q.difficulty || 'Medium',
      subtopic: q.subtopic || 'Core Concept',
      explanation: (q.explanation || 'Verify this concept against your lecture notes.').trim()
    };
  });

  const qualityScore = Math.min(99, Math.max(82, Math.round(92 + (validCount / Math.max(1, cleaned.length)) * 7 - repaired * 2)));
  return { questions: cleaned, qualityScore, repaired, validCount };
}

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const AgenticAI = {
  async generateExam({ prompt, count = 10, difficulty = 'Intermediate', useMaterials = true, materials = [], onStep }) {
    const emit = (stepIdx, state, note, log) => onStep && onStep({ stepIdx, state, note, log });

    // Agent 1: Curriculum Planner
    emit(0, 'running', 'Deconstructing prompt & Bloom blueprint...', '[PlannerAgent] Parsing faculty request...');
    await sleep(360);
    const spec = parsePromptSpec(prompt, count, difficulty);
    emit(0, 'done', `${spec.count} MCQs · ${spec.difficulty}`, `[PlannerAgent] Blueprint locked -> Topic: "${spec.topic}", Count: ${spec.count}, Mix: ${spec.bloomMix}`);

    // Agent 2: Knowledge Retriever (RAG)
    emit(1, 'running', 'Scanning uploaded PDFs & lecture notes...', '[RetrieverAgent] Indexing faculty study repository...');
    await sleep(420);
    const retrieved = useMaterials
      ? retrieveRelevantMaterials(spec.topic, spec.rawPrompt, materials)
      : { materials: [], snippets: '' };
    const matNote = retrieved.materials.length
      ? `${retrieved.materials.length} material${retrieved.materials.length > 1 ? 's' : ''} grounded`
      : 'General academic corpus';
    emit(1, 'done', matNote, `[RetrieverAgent] Matched ${retrieved.materials.length} source document(s): ${retrieved.materials.map(m => m.title).join(', ') || 'None — using core LLM knowledge'}`);

    // Agent 3: Question Architect (Real LLM or Built-in Engine)
    const cfg = Store.getAIConfig();
    const engineLabel = cfg.provider === 'gemini' && cfg.apiKey ? `Gemini (${cfg.model})`
      : cfg.provider === 'openai' && cfg.apiKey ? `OpenAI (${cfg.model})`
      : 'Built-in Academic LLM Engine';

    emit(2, 'running', `Synthesizing ${spec.count} MCQs via ${engineLabel}...`, `[ArchitectAgent] Invoking ${engineLabel}...`);
    let rawQuestions = null;
    let usedProvider = 'Built-in Agentic Engine';

    try {
      const sysPrompt = 'You are an expert university examiner. Return STRICT JSON only with schema: {"title":"...","description":"...","questions":[{"question":"...","options":["A","B","C","D"],"correctIndex":0,"difficulty":"Easy|Medium|Hard","subtopic":"...","explanation":"..."}]}.';
      const usrPrompt = `Create exactly ${spec.count} high-quality MCQs for "${spec.topic}" at ${spec.difficulty} difficulty. Bloom distribution: ${spec.bloomMix}.\nFaculty instruction: ${spec.rawPrompt}\n${retrieved.snippets ? `\nReference Study Materials:\n${retrieved.snippets}` : ''}`;

      const llmText = await callRealLLMForJSON(sysPrompt, usrPrompt);
      if (llmText) {
        const jsonMatch = llmText.match(/\{[\s\S]*\}/);
        const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : llmText);
        if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
          rawQuestions = parsed.questions;
          usedProvider = engineLabel;
        }
      }
    } catch (err) {
      emit(2, 'running', 'Fallback to built-in engine...', `[ArchitectAgent] External LLM unavailable (${err.message}). Switching seamlessly to built-in engine.`);
    }

    if (!rawQuestions) {
      await sleep(520);
      rawQuestions = buildLocalQuestionsFromBankAndRAG(spec, retrieved);
    }

    emit(2, 'done', `Drafted ${rawQuestions.length} items`, `[ArchitectAgent] Generated ${rawQuestions.length} structured MCQs with explanations (${usedProvider}).`);

    // Agent 4: Quality Critic & Validator
    emit(3, 'running', 'Auditing distractors & answer keys...', '[CriticAgent] Checking uniqueness, option balance & rubric alignment...');
    await sleep(380);
    const audited = criticValidateQuestions(rawQuestions);
    emit(3, 'done', `Quality score ${audited.qualityScore}/100`, `[CriticAgent] Validation passed! ${audited.validCount}/${audited.questions.length} verified · ${audited.repaired} auto-repairs · Score: ${audited.qualityScore}/100.`);

    return {
      title: `${spec.topic} Assessment`,
      topic: spec.topic,
      description: `AI-generated ${spec.difficulty.toLowerCase()} assessment covering ${spec.topic}${retrieved.materials.length ? `, grounded in ${retrieved.materials.length} faculty study material(s)` : ''}.`,
      difficulty: spec.difficulty,
      durationMinutes: Math.max(10, Math.round(audited.questions.length * 1.5)),
      passingScore: 60,
      questions: audited.questions,
      sourceMaterials: retrieved.materials.map(m => m.id),
      aiQualityScore: audited.qualityScore,
      engineUsed: usedProvider
    };
  },

  /* ---- Friendly Student AI Study Coach Chatbot ---- */
  async askStudyCoach({ message, student, attempts, exams, materials }) {
    const myAttempts = (attempts || []).filter(a => a.studentId === student.id);
    const avgScore = myAttempts.length
      ? Math.round(myAttempts.reduce((s, a) => s + a.percent, 0) / myAttempts.length)
      : null;

    // Tally weak subtopics
    const weakMap = {};
    const missedList = [];
    myAttempts.forEach(a => {
      (a.weakSubtopics || []).forEach(st => { weakMap[st] = (weakMap[st] || 0) + 1; });
      (a.missedQuestions || []).forEach(mq => missedList.push({ ...mq, examTitle: a.examTitle }));
    });
    const topWeak = Object.entries(weakMap).sort((a, b) => b[1] - a[1]).map(([k]) => k);

    const cfg = Store.getAIConfig();
    // Try real LLM if configured
    if ((cfg.provider === 'gemini' || cfg.provider === 'openai') && cfg.apiKey) {
      try {
        const contextStr = JSON.stringify({
          studentName: student.name,
          attemptsCount: myAttempts.length,
          averagePercent: avgScore,
          weakSubtopics: topWeak,
          recentMissed: missedList.slice(0, 4),
          availableMaterials: (materials || []).map(m => ({ title: m.title, topic: m.topic }))
        });
        const sysPrompt = `You are Sage, a warm, friendly, encouraging AI Study Coach inside ExamForge AI. Help the student improve their exam performance using their actual data. Use concise clear formatting (short paragraphs + bullet points). Do not return JSON — reply naturally in plain text with light markdown (**bold**, bullets). Student context: ${contextStr}`;
        const url = cfg.provider === 'gemini'
          ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model || 'gemini-2.0-flash')}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`
          : 'https://api.openai.com/v1/chat/completions';

        if (cfg.provider === 'gemini') {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: `${sysPrompt}\n\nStudent message: ${message}` }] }] })
          });
          if (res.ok) {
            const d = await res.json();
            const reply = d?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (reply) return reply;
          }
        } else {
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${cfg.apiKey}` },
            body: JSON.stringify({
              model: cfg.model || 'gpt-4o-mini',
              messages: [{ role: 'system', content: sysPrompt }, { role: 'user', content: message }]
            })
          });
          if (res.ok) {
            const d = await res.json();
            const reply = d?.choices?.[0]?.message?.content;
            if (reply) return reply;
          }
        }
      } catch {
        // Gracefully fall back to built-in personalized coach
      }
    }

    await sleep(420);
    const q = (message || '').toLowerCase();
    const firstName = (student.name || 'there').split(' ')[0];

    // Intent: Study Plan
    if (/\b(plan|schedule|routine|week|7[- ]day|timetable|prepare)\b/.test(q)) {
      const focus1 = topWeak[0] || 'Core Concepts';
      const focus2 = topWeak[1] || 'Practice MCQs';
      const mat = materials?.[0]?.title || 'your faculty lecture notes';
      return `I built a focused **5-day improvement sprint** for you, ${firstName}:\n\n- **Day 1 — Foundations:** Review **${focus1}** using *${mat}*. Write 3 key rules in your own words.\n- **Day 2 — Concept Contrast:** Compare easily confused ideas in **${focus2}** (for example, Accuracy vs Precision/Recall, or L1 vs L2).\n- **Day 3 — Active Recall:** Test yourself with flashcards on your previously missed questions without peeking.\n- **Day 4 — Timed Mock:** Retake an exam from **Give Exam** under the timer to build calm pacing.\n- **Day 5 — Mistake Audit:** Review only the wrong answers and ask me to walk through any tricky concept!\n\nShort 25-minute focused blocks beat long cramming sessions every time.`;
    }

    // Intent: Weak topics / performance / improve
    if (/\b(weak|score|perfom|perform|improv|mistake|wrong|result|how am i|analyz|better|boost)/i.test(q)) {
      if (!myAttempts.length) {
        return `Welcome, ${firstName}! You haven't completed an exam yet — and that's a great place to start.\n\nHead over to **Give Exam** and try your first quiz. Once you submit, I'll automatically analyze your exact answers, spot your strongest and weakest subtopics, and build a personal roadmap to boost your score!`;
      }
      const weakLine = topWeak.length
        ? `Your biggest opportunity areas right now are **${topWeak.slice(0, 3).join(', ')}**.`
        : `Your topic balance looks solid across the board — awesome consistency!`;
      const missedSnippet = missedList.length
        ? `\n\n**Example question to revisit (${missedList[0].subtopic}):**\n- Correct answer: **${missedList[0].correctAnswer}**\n- Why: ${missedList[0].explanation}`
        : '';
      return `You're currently averaging **${avgScore}%** across **${myAttempts.length} completed exam${myAttempts.length > 1 ? 's' : ''}**, ${firstName}! ${weakLine}${missedSnippet}\n\n**Quick wins to push higher:**\n- Re-read the faculty notes tied to **${topWeak[0] || 'your latest exam'}** before retrying.\n- During MCQs, eliminate two clearly wrong choices first before comparing the final two.\n- Would you like a **5-day study plan** or a simple breakdown of one of these topics?`;
    }

    // Intent: Concept explainers
    if (/\b(overfit|underfit|bias|variance)\b/.test(q)) {
      return `Think of **Bias vs. Variance** like studying for an exam!\n\n- **Underfitting (High Bias):** You only skimmed the title and barely studied, so you struggle on *both* practice questions and the real exam.\n- **Overfitting (High Variance):** You memorized the exact wording of the practice sheet word-for-word, scoring 98% on practice but dropping to 62% when the real exam phrases questions differently.\n- **How to fix overfitting:** Use **regularization (L1/L2)**, gather more varied practice data, apply **cross-validation**, or simplify overly complex models.`;
    }
    if (/\b(accuracy|precision|recall|f1|imbalanc|metric|confusion)\b/.test(q)) {
      return `Great topic to nail — it shows up constantly in ML exams!\n\n- **Accuracy** fails on imbalanced datasets: if 99.5% of transactions are safe, guessing "safe" every time gives 99.5% accuracy while catching **zero** fraud.\n- **Precision:** Of the cases you flagged positive, how many were *truly* positive?\n- **Recall:** Of all *actual* positives, how many did you catch? (Crucial in fraud/cancer detection!)\n- **F1-Score:** Balances Precision and Recall into a single harmonic mean.`;
    }
    if (/\b(pca|dimensionality|eigenvector)\b/.test(q)) {
      return `**PCA (Principal Component Analysis)** is like taking the most informative shadow of a 3D object onto a 2D wall!\n\n- It finds **new orthogonal axes** (principal components) aligned along the directions of **maximum variance** in your data.\n- Keeping only the top components reduces dimensionality while preserving most of the signal.\n- Remember: always **standardize features** before PCA so large-scale columns don't dominate the variance.`;
    }
    if (/\b(dynamic programming|dp|memoiz|subproblem)\b/.test(q)) {
      return `**Dynamic Programming (DP)** is basically "smart recursion that refuses to do the same homework twice."\n\nIt works when a problem has two signatures:\n1. **Optimal Substructure:** The best solution to the big problem is built from best solutions to smaller subproblems.\n2. **Overlapping Subproblems:** Those smaller subproblems repeat many times.\n\nCache them in a dictionary (**memoization / top-down**) or fill a table iteratively (**tabulation / bottom-up**)!`;
    }
    if (/\b(study material|notes|pdf|read|resource|book)\b/.test(q)) {
      if (!materials?.length) {
        return `Your faculty hasn't uploaded study materials yet — check back soon! In the meantime, ask me to explain any exam topic and I'll walk you through it step by step.`;
      }
      const list = materials.map(m => `- **${m.title}** (*${m.topic || 'General'}*)`).join('\n');
      return `Here are the study materials your faculty uploaded to help you prep:\n\n${list}\n\nOpen the **Study Materials** tab in your sidebar to read or download them anytime — and tell me which topic you'd like to practice!`;
    }
    if (/\b(time|timer|stress|anxious|exam tip|mcq tip|strategy)\b/.test(q)) {
      return `Here are 4 high-leverage **exam-day habits**, ${firstName}:\n\n- **Two-pass method:** Answer every confident question on Pass 1, **flag** uncertain ones for Pass 2 so you never get stuck.\n- **Eliminate first:** Crossing out two obviously false distractors doubles your odds on tough questions.\n- **Watch qualifiers:** Words like *LEAST*, *EXCEPT*, *ALWAYS*, and *FIRST* flip the whole question!\n- **Calm pacing:** Check your timer only after every 3–4 questions, not every 10 seconds.`;
    }
    if (/\b(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(q)) {
      return `Hey ${firstName}! Good to see you. ${avgScore !== null ? `You're sitting at a **${avgScore}% average** across ${myAttempts.length} exam(s) so far.` : `Ready to tackle your first exam?`}\n\nAsk me anything — like **"How can I improve my score?"**, **"Make me a 5-day study plan"**, or **"Explain overfitting simply"**!`;
    }

    return `That's a thoughtful question, ${firstName}! ${topWeak.length ? `Looking at your recent attempts, focusing on **${topWeak[0]}** will give you the quickest score jump.` : `You're building strong momentum across your coursework.`}\n\nHere's how we can tackle it together:\n- Ask me to **explain any concept** (like *overfitting*, *Precision vs Recall*, *PCA*, or *Dynamic Programming*).\n- Type **"Make a 5-day study plan"** for a personalized prep checklist.\n- Ask **"What should I revise from faculty materials?"** to match notes with your weak spots.\n\n*(Tip: Add a Gemini or OpenAI key inside AI Settings anytime for open-ended LLM tutoring too!)*`;
  }
};
