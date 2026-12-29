/* ==========================================================================
   ExamForge AI — Unified Data Store
   Persists seamlessly in localStorage (zero-setup mode) AND automatically
   syncs with backend/server.py when launched via Python.
   ========================================================================== */

const STORAGE_KEY = 'examforge_db_v1';
const SESSION_KEY = 'examforge_session_v1';
const AI_CONFIG_KEY = 'examforge_ai_config_v1';

function buildSeedData() {
  const now = Date.now();
  const day = 86400000;
  const iso = (offsetMs) => new Date(now + offsetMs).toISOString().slice(0, 16);

  return {
    users: [
      {
        id: 'u-fac-1',
        name: 'Dr. Priya Nair',
        email: 'faculty@examforge.ai',
        passwordHash: hashPassword('faculty123'),
        role: 'faculty',
        department: 'Computer Science & AI',
        createdAt: new Date(now - 30 * day).toISOString()
      },
      {
        id: 'u-stu-1',
        name: 'Aarav Sharma',
        email: 'student@examforge.ai',
        passwordHash: hashPassword('student123'),
        role: 'student',
        department: 'B.Tech CSE · Sem 6',
        rollNo: 'CS21-014',
        createdAt: new Date(now - 25 * day).toISOString()
      },
      {
        id: 'u-stu-2',
        name: 'Meera Patel',
        email: 'meera@examforge.ai',
        passwordHash: hashPassword('student123'),
        role: 'student',
        department: 'B.Tech CSE · Sem 6',
        rollNo: 'CS21-027',
        createdAt: new Date(now - 24 * day).toISOString()
      },
      {
        id: 'u-stu-3',
        name: 'Rohan Verma',
        email: 'rohan@examforge.ai',
        passwordHash: hashPassword('student123'),
        role: 'student',
        department: 'B.Tech AI & DS · Sem 6',
        rollNo: 'AI21-009',
        createdAt: new Date(now - 22 * day).toISOString()
      },
      {
        id: 'u-stu-4',
        name: 'Ananya Iyer',
        email: 'ananya@examforge.ai',
        passwordHash: hashPassword('student123'),
        role: 'student',
        department: 'B.Tech CSE · Sem 6',
        rollNo: 'CS21-033',
        createdAt: new Date(now - 20 * day).toISOString()
      }
    ],
    exams: [
      {
        id: 'ex-ml-101',
        title: 'Machine Learning Fundamentals',
        topic: 'Machine Learning',
        description: 'Core concepts covering supervised learning, bias-variance tradeoff, regularization, evaluation metrics, and ensemble methods.',
        difficulty: 'Intermediate',
        durationMinutes: 15,
        passingScore: 60,
        status: 'published',
        scheduledStart: iso(-2 * day),
        scheduledEnd: iso(14 * day),
        createdBy: 'u-fac-1',
        createdByName: 'Dr. Priya Nair',
        sourceMaterials: ['mat-ml-1'],
        aiQualityScore: 96,
        createdAt: new Date(now - 3 * day).toISOString(),
        questions: [
          {
            id: 'q-ml-1',
            question: 'Which phenomenon occurs when a model learns noise and random fluctuations in the training data, leading to poor generalization on unseen data?',
            options: ['Underfitting', 'Overfitting', 'Feature scaling', 'Gradient vanishing'],
            correctIndex: 1,
            difficulty: 'Easy',
            subtopic: 'Bias-Variance',
            explanation: 'Overfitting happens when a model has overly high variance and memorizes training noise instead of learning generalizable patterns.'
          },
          {
            id: 'q-ml-2',
            question: 'In a highly imbalanced binary classification task (such as fraud detection with 0.5% positive cases), which evaluation metric is generally LEAST informative on its own?',
            options: ['Precision-Recall AUC', 'F1-Score', 'Overall Accuracy', 'Recall (Sensitivity)'],
            correctIndex: 2,
            difficulty: 'Medium',
            subtopic: 'Evaluation Metrics',
            explanation: 'A trivial model predicting only the majority class achieves 99.5% accuracy while catching zero fraud cases.'
          },
          {
            id: 'q-ml-3',
            question: 'How does L1 (Lasso) regularization differ from L2 (Ridge) regularization in linear regression?',
            options: [
              'L1 adds squared weights and never zeros coefficients',
              'L1 adds absolute weight penalties and can produce sparse models by driving some coefficients to exactly zero',
              'L1 is only applicable to unsupervised clustering',
              'L2 performs automatic feature elimination while L1 does not'
            ],
            correctIndex: 1,
            difficulty: 'Medium',
            subtopic: 'Regularization',
            explanation: 'The diamond-shaped L1 constraint region intersects axes at corners, naturally encouraging zero-valued weights (feature selection).'
          },
          {
            id: 'q-ml-4',
            question: 'What is the primary purpose of k-fold cross-validation during model development?',
            options: [
              'To permanently double the size of the test dataset',
              'To obtain a more reliable estimate of out-of-sample performance and reduce split variance',
              'To replace the need for feature engineering',
              'To speed up gradient descent convergence'
            ],
            correctIndex: 1,
            difficulty: 'Easy',
            subtopic: 'Model Validation',
            explanation: 'Rotating the validation fold across k partitions lets every observation be used for both training and validation, stabilizing performance estimates.'
          },
          {
            id: 'q-ml-5',
            question: 'Which technique builds multiple decision trees independently on bootstrap samples and aggregates their predictions to primarily reduce variance?',
            options: ['Random Forest (Bagging)', 'AdaBoost', 'k-Means Clustering', 'Principal Component Analysis'],
            correctIndex: 0,
            difficulty: 'Medium',
            subtopic: 'Ensemble Methods',
            explanation: 'Bagging + random feature subsampling in Random Forests averages uncorrelated trees, sharply reducing variance.'
          },
          {
            id: 'q-ml-6',
            question: 'During gradient descent, what happens if the learning rate is set excessively high?',
            options: [
              'The loss function is guaranteed to converge monotonically',
              'Updates overshoot the minimum and the loss may oscillate or diverge',
              'Training becomes identical to k-Nearest Neighbors',
              'Model bias automatically drops to zero'
            ],
            correctIndex: 1,
            difficulty: 'Easy',
            subtopic: 'Optimization',
            explanation: 'Large step sizes jump past the valley floor of the loss surface, producing divergence or unstable oscillations.'
          },
          {
            id: 'q-ml-7',
            question: 'Which algorithm is specifically designed to maximize the margin between separating hyperplanes of different classes?',
            options: ['Naive Bayes', 'Support Vector Machine (SVM)', 'k-Means', 'Apriori'],
            correctIndex: 1,
            difficulty: 'Medium',
            subtopic: 'Classification',
            explanation: 'SVMs locate the optimal hyperplane that maximizes the distance to the nearest training samples (support vectors).'
          },
          {
            id: 'q-ml-8',
            question: 'What is the main objective of Principal Component Analysis (PCA)?',
            options: [
              'Predict discrete class labels using Bayes theorem',
              'Project data onto orthogonal axes capturing maximum variance to reduce dimensionality',
              'Assign cluster centroids by minimizing Euclidean distance',
              'Generate synthetic labeled text examples'
            ],
            correctIndex: 1,
            difficulty: 'Medium',
            subtopic: 'Dimensionality Reduction',
            explanation: 'PCA computes eigenvectors of the covariance matrix and keeps the top components explaining the largest share of variance.'
          },
          {
            id: 'q-ml-9',
            question: 'Why is feature scaling (standardization or normalization) particularly important for k-NN and gradient-based models?',
            options: [
              'It prevents distance and gradient updates from being dominated by features with larger numeric ranges',
              'It converts categorical text directly into SQL tables',
              'It guarantees 100% test accuracy on all datasets',
              'It eliminates missing values automatically'
            ],
            correctIndex: 0,
            difficulty: 'Easy',
            subtopic: 'Preprocessing',
            explanation: 'Without scaling, a feature measured in thousands overwhelms a feature measured between 0 and 1 in Euclidean distance and gradient contours.'
          },
          {
            id: 'q-ml-10',
            question: 'A model displays 98% training accuracy but only 62% validation accuracy. Which remedial action is most appropriate first?',
            options: [
              'Increase model depth and remove regularization',
              'Add regularization, gather more training data, or reduce model complexity',
              'Train for ten times more epochs on the same small set',
              'Switch off cross-validation'
            ],
            correctIndex: 1,
            difficulty: 'Hard',
            subtopic: 'Bias-Variance',
            explanation: 'A large train-validation gap signals high variance (overfitting). Stronger regularization, pruning complexity, or more data helps restore generalization.'
          }
        ]
      },
      {
        id: 'ex-dsa-201',
        title: 'Data Structures & Algorithms',
        topic: 'Data Structures & Algorithms',
        description: 'Asymptotic complexity, trees, heaps, graph traversals, and dynamic programming essentials.',
        difficulty: 'Intermediate',
        durationMinutes: 12,
        passingScore: 60,
        status: 'published',
        scheduledStart: iso(-1 * day),
        scheduledEnd: iso(10 * day),
        createdBy: 'u-fac-1',
        createdByName: 'Dr. Priya Nair',
        sourceMaterials: ['mat-dsa-1'],
        aiQualityScore: 94,
        createdAt: new Date(now - 5 * day).toISOString(),
        questions: [
          {
            id: 'q-dsa-1',
            question: 'What is the worst-case time complexity of binary search on a sorted array of n elements?',
            options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
            correctIndex: 1,
            difficulty: 'Easy',
            subtopic: 'Searching',
            explanation: 'Each comparison halves the remaining search space, resulting in at most log2(n) steps.'
          },
          {
            id: 'q-dsa-2',
            question: 'Which data structure follows the First-In, First-Out (FIFO) principle and is used by Breadth-First Search (BFS)?',
            options: ['Stack', 'Queue', 'Min-Heap', 'Binary Search Tree'],
            correctIndex: 1,
            difficulty: 'Easy',
            subtopic: 'Graphs & Traversals',
            explanation: 'A queue ensures vertices are explored level by level in the order they were discovered.'
          },
          {
            id: 'q-dsa-3',
            question: 'Which sorting algorithm guarantees O(n log n) time complexity in the worst case and is stable?',
            options: ['Quick Sort', 'Selection Sort', 'Merge Sort', 'Bubble Sort'],
            correctIndex: 2,
            difficulty: 'Medium',
            subtopic: 'Sorting',
            explanation: 'Merge Sort always splits arrays evenly and preserves the relative order of equal keys.'
          },
          {
            id: 'q-dsa-4',
            question: 'Which traversal of a Binary Search Tree (BST) always produces its node values in non-decreasing sorted order?',
            options: ['Pre-order', 'In-order', 'Post-order', 'Level-order'],
            correctIndex: 1,
            difficulty: 'Easy',
            subtopic: 'Trees',
            explanation: 'In-order visits Left → Root → Right, respecting the BST invariant at every subtree.'
          },
          {
            id: 'q-dsa-5',
            question: 'Which two properties must a problem exhibit to be solved efficiently with Dynamic Programming?',
            options: [
              'Greedy choice and random hashing',
              'Optimal substructure and overlapping subproblems',
              'Sorted input and constant memory',
              'Unique keys and undirected edges'
            ],
            correctIndex: 1,
            difficulty: 'Medium',
            subtopic: 'Dynamic Programming',
            explanation: 'DP caches results of overlapping subproblems and combines optimal sub-solutions to construct the global optimum.'
          },
          {
            id: 'q-dsa-6',
            question: 'What is the time complexity to insert an element into a binary min-heap containing n elements?',
            options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
            correctIndex: 1,
            difficulty: 'Medium',
            subtopic: 'Heaps',
            explanation: 'Inserting appends at the bottom leaf and bubbles up along a path bounded by the heap height O(log n).'
          }
        ]
      },
      {
        id: 'ex-dbms-301',
        title: 'Database Management & SQL',
        topic: 'DBMS & SQL',
        description: 'Relational algebra, normalization forms (1NF–BCNF), indexing, and ACID transaction guarantees.',
        difficulty: 'Beginner',
        durationMinutes: 10,
        passingScore: 60,
        status: 'scheduled',
        scheduledStart: iso(2 * day),
        scheduledEnd: iso(9 * day),
        createdBy: 'u-fac-1',
        createdByName: 'Dr. Priya Nair',
        sourceMaterials: ['mat-dbms-1'],
        aiQualityScore: 95,
        createdAt: new Date(now - 1 * day).toISOString(),
        questions: [
          {
            id: 'q-db-1',
            question: 'Which ACID property guarantees that a transaction either completes entirely or leaves the database unchanged?',
            options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
            correctIndex: 0,
            difficulty: 'Easy',
            subtopic: 'Transactions',
            explanation: 'Atomicity implements all-or-nothing execution with rollback on failure.'
          },
          {
            id: 'q-db-2',
            question: 'Which SQL clause is used to filter aggregated groups AFTER a GROUP BY operation?',
            options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
            correctIndex: 1,
            difficulty: 'Easy',
            subtopic: 'SQL Queries',
            explanation: 'WHERE filters individual rows before grouping; HAVING filters groups after aggregation.'
          },
          {
            id: 'q-db-3',
            question: 'A relation is in Third Normal Form (3NF) when it is in 2NF and has no what?',
            options: ['Primary keys', 'Transitive dependencies of non-prime attributes on a candidate key', 'Foreign keys', 'Indexes'],
            correctIndex: 1,
            difficulty: 'Medium',
            subtopic: 'Normalization',
            explanation: '3NF eliminates non-key attributes depending indirectly on the key via another non-key attribute.'
          },
          {
            id: 'q-db-4',
            question: 'What primary data structure do most relational databases use for general-purpose range-searchable indexes?',
            options: ['B+ Tree', 'Circular Queue', 'Stack', 'Undirected Graph'],
            correctIndex: 0,
            difficulty: 'Medium',
            subtopic: 'Indexing',
            explanation: 'B+ Trees keep sorted keys in linked leaf nodes for fast equality and range scans.'
          },
          {
            id: 'q-db-5',
            question: 'Which JOIN returns all rows from the left table and matched rows from the right table (or NULL when unmatched)?',
            options: ['INNER JOIN', 'LEFT OUTER JOIN', 'CROSS JOIN', 'NATURAL JOIN'],
            correctIndex: 1,
            difficulty: 'Easy',
            subtopic: 'SQL Joins',
            explanation: 'LEFT OUTER JOIN preserves every record from the left relation even if no matching right row exists.'
          }
        ]
      }
    ],
    materials: [
      {
        id: 'mat-ml-1',
        title: 'Lecture 04 — Regularization, Bias-Variance & Evaluation.txt',
        topic: 'Machine Learning',
        fileType: 'txt',
        size: 1842,
        uploadedBy: 'Dr. Priya Nair',
        uploadedAt: new Date(now - 4 * day).toISOString(),
        content: `Machine Learning Revision Notes — Supervised Learning & Diagnostics

1. Bias-Variance Tradeoff:
High bias causes underfitting (poor training and validation scores). High variance causes overfitting (high training accuracy, weak validation accuracy). Remedy overfitting with regularization (L1 Lasso / L2 Ridge), cross-validation, pruning, or collecting additional representative data.

2. Regularization Techniques:
L1 (Lasso) adds lambda * sum(|w|) to the loss function. It produces sparse coefficient vectors and acts as automatic feature selection.
L2 (Ridge) adds lambda * sum(w^2) to the loss function. It shrinks large weights smoothly toward zero without eliminating features.

3. Evaluation Metrics for Imbalanced Data:
Accuracy is misleading when classes are skewed (e.g., 99% negative, 1% positive). Always inspect Precision, Recall, F1-score, and Precision-Recall AUC. Recall is vital when false negatives are costly (medical screening, fraud).

4. Cross-Validation & Feature Scaling:
k-Fold cross-validation rotates the validation fold across k equal partitions to stabilize generalization estimates. Standardization (z-score) and normalization prevent large-scale features from dominating Euclidean distance (k-NN) and gradient descent optimization.`
      },
      {
        id: 'mat-dsa-1',
        title: 'Algorithms Cheat Sheet — Graphs, Heaps & DP.md',
        topic: 'Data Structures & Algorithms',
        fileType: 'md',
        size: 1320,
        uploadedBy: 'Dr. Priya Nair',
        uploadedAt: new Date(now - 6 * day).toISOString(),
        content: `Core Algorithms & Complexity Summary

- Searching: Binary search runs in O(log n) worst-case on sorted arrays.
- Graph Traversal: BFS uses a Queue (FIFO) and finds shortest paths in unweighted graphs. DFS uses a Stack / recursion for cycle detection and topological sorting.
- Sorting: Merge Sort guarantees O(n log n) worst case and stability using divide-and-conquer.
- Trees & Heaps: In-order traversal of a BST yields sorted output. Binary heap insert and extract-min run in O(log n).
- Dynamic Programming: Requires optimal substructure and overlapping subproblems. Choose memoization (top-down) or tabulation (bottom-up) to reduce exponential recursion to polynomial time.`
      },
      {
        id: 'mat-dbms-1',
        title: 'Unit 3 — Normalization & ACID Transactions Guide.pdf',
        topic: 'DBMS & SQL',
        fileType: 'pdf',
        size: 42810,
        uploadedBy: 'Dr. Priya Nair',
        uploadedAt: new Date(now - 2 * day).toISOString(),
        content: `Database Management Systems — Study Guide

ACID Properties: Atomicity (all-or-nothing), Consistency (preserves schema constraints), Isolation (concurrent transactions do not corrupt each other), Durability (committed data survives crashes).

Normalization: 1NF removes repeating groups; 2NF removes partial dependencies on composite keys; 3NF removes transitive dependencies; BCNF ensures every determinant is a superkey.

SQL Execution Order: FROM -> JOIN -> WHERE -> GROUP BY -> HAVING -> SELECT -> ORDER BY -> LIMIT. Use B+ Tree indexes to accelerate range and equality queries.`
      }
    ],
    attempts: [
      {
        id: 'att-1',
        examId: 'ex-ml-101',
        examTitle: 'Machine Learning Fundamentals',
        topic: 'Machine Learning',
        studentId: 'u-stu-1',
        studentName: 'Aarav Sharma',
        answers: { 0: 1, 1: 0, 2: 1, 3: 1, 4: 0, 5: 1, 6: 1, 7: 2, 8: 0, 9: 0 },
        score: 7,
        total: 10,
        percent: 70,
        passed: true,
        durationSeconds: 512,
        weakSubtopics: ['Evaluation Metrics', 'Dimensionality Reduction', 'Bias-Variance'],
        missedQuestions: [
          {
            question: 'In a highly imbalanced binary classification task (such as fraud detection with 0.5% positive cases), which evaluation metric is generally LEAST informative on its own?',
            yourAnswer: 'Precision-Recall AUC',
            correctAnswer: 'Overall Accuracy',
            subtopic: 'Evaluation Metrics',
            explanation: 'A trivial model predicting only the majority class achieves 99.5% accuracy while catching zero fraud cases.'
          },
          {
            question: 'What is the main objective of Principal Component Analysis (PCA)?',
            yourAnswer: 'Assign cluster centroids by minimizing Euclidean distance',
            correctAnswer: 'Project data onto orthogonal axes capturing maximum variance to reduce dimensionality',
            subtopic: 'Dimensionality Reduction',
            explanation: 'PCA computes eigenvectors of the covariance matrix and keeps the top components explaining the largest share of variance.'
          },
          {
            question: 'A model displays 98% training accuracy but only 62% validation accuracy. Which remedial action is most appropriate first?',
            yourAnswer: 'Increase model depth and remove regularization',
            correctAnswer: 'Add regularization, gather more training data, or reduce model complexity',
            subtopic: 'Bias-Variance',
            explanation: 'A large train-validation gap signals high variance (overfitting). Stronger regularization, pruning complexity, or more data helps restore generalization.'
          }
        ],
        submittedAt: new Date(now - 2 * day + 3600000).toISOString()
      },
      {
        id: 'att-2',
        examId: 'ex-ml-101',
        examTitle: 'Machine Learning Fundamentals',
        topic: 'Machine Learning',
        studentId: 'u-stu-2',
        studentName: 'Meera Patel',
        answers: {},
        score: 9,
        total: 10,
        percent: 90,
        passed: true,
        durationSeconds: 440,
        weakSubtopics: ['Regularization'],
        missedQuestions: [],
        submittedAt: new Date(now - 2 * day + 7200000).toISOString()
      },
      {
        id: 'att-3',
        examId: 'ex-ml-101',
        examTitle: 'Machine Learning Fundamentals',
        topic: 'Machine Learning',
        studentId: 'u-stu-3',
        studentName: 'Rohan Verma',
        answers: {},
        score: 5,
        total: 10,
        percent: 50,
        passed: false,
        durationSeconds: 618,
        weakSubtopics: ['Regularization', 'Bias-Variance', 'Optimization'],
        missedQuestions: [],
        submittedAt: new Date(now - 1 * day - 14400000).toISOString()
      },
      {
        id: 'att-4',
        examId: 'ex-ml-101',
        examTitle: 'Machine Learning Fundamentals',
        topic: 'Machine Learning',
        studentId: 'u-stu-4',
        studentName: 'Ananya Iyer',
        answers: {},
        score: 8,
        total: 10,
        percent: 80,
        passed: true,
        durationSeconds: 486,
        weakSubtopics: ['Dimensionality Reduction'],
        missedQuestions: [],
        submittedAt: new Date(now - 1 * day - 3600000).toISOString()
      },
      {
        id: 'att-5',
        examId: 'ex-dsa-201',
        examTitle: 'Data Structures & Algorithms',
        topic: 'Data Structures & Algorithms',
        studentId: 'u-stu-1',
        studentName: 'Aarav Sharma',
        answers: { 0: 1, 1: 1, 2: 2, 3: 1, 4: 0, 5: 1 },
        score: 5,
        total: 6,
        percent: 83,
        passed: true,
        durationSeconds: 325,
        weakSubtopics: ['Dynamic Programming'],
        missedQuestions: [
          {
            question: 'Which two properties must a problem exhibit to be solved efficiently with Dynamic Programming?',
            yourAnswer: 'Greedy choice and random hashing',
            correctAnswer: 'Optimal substructure and overlapping subproblems',
            subtopic: 'Dynamic Programming',
            explanation: 'DP caches results of overlapping subproblems and combines optimal sub-solutions to construct the global optimum.'
          }
        ],
        submittedAt: new Date(now - 18 * 3600000).toISOString()
      },
      {
        id: 'att-6',
        examId: 'ex-dsa-201',
        examTitle: 'Data Structures & Algorithms',
        topic: 'Data Structures & Algorithms',
        studentId: 'u-stu-2',
        studentName: 'Meera Patel',
        answers: {},
        score: 6,
        total: 6,
        percent: 100,
        passed: true,
        durationSeconds: 290,
        weakSubtopics: [],
        missedQuestions: [],
        submittedAt: new Date(now - 12 * 3600000).toISOString()
      },
      {
        id: 'att-7',
        examId: 'ex-dsa-201',
        examTitle: 'Data Structures & Algorithms',
        topic: 'Data Structures & Algorithms',
        studentId: 'u-stu-4',
        studentName: 'Ananya Iyer',
        answers: {},
        score: 4,
        total: 6,
        percent: 67,
        passed: true,
        durationSeconds: 410,
        weakSubtopics: ['Heaps', 'Dynamic Programming'],
        missedQuestions: [],
        submittedAt: new Date(now - 8 * 3600000).toISOString()
      }
    ]
  };
}

function hashPassword(pwd) {
  // Deterministic lightweight client hash for demo/localStorage accounts
  let h = 5381;
  const s = `ef_salt_${pwd}`;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h) ^ s.charCodeAt(i);
  }
  return `ef_${(h >>> 0).toString(16)}`;
}

function generateId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const Store = {
  backendOnline: false,

  async init() {
    // Seed localStorage immediately if empty
    if (!localStorage.getItem(STORAGE_KEY)) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(buildSeedData()));
    }

    // Attempt to detect optional Python backend (only on http/https)
    if (window.location.protocol.startsWith('http')) {
      try {
        const res = await fetch('/api/health', { method: 'GET', cache: 'no-store' });
        if (res.ok) {
          this.backendOnline = true;
          const remoteRes = await fetch('/api/state', { cache: 'no-store' });
          if (remoteRes.ok) {
            const remoteData = await remoteRes.json();
            const localData = this.load();
            if (remoteData && Array.isArray(remoteData.users) && remoteData.users.length) {
              const remoteTs = remoteData._updatedAt || 0;
              const localTs = localData._updatedAt || 0;
              if (remoteTs >= localTs) {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteData));
              } else {
                await this.syncToBackend(localData);
              }
            } else {
              // Hydrate fresh backend with seed data
              await this.syncToBackend(localData);
            }
          }
        }
      } catch {
        this.backendOnline = false;
      }
    }
    return this.backendOnline;
  },

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = buildSeedData();
        seed._updatedAt = Date.now();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return JSON.parse(raw);
    } catch {
      const seed = buildSeedData();
      seed._updatedAt = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
  },

  save(data) {
    data._updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (this.backendOnline) {
      this.syncToBackend(data);
    }
  },

  async syncToBackend(data) {
    try {
      await fetch('/api/state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch {
      // Keep working smoothly offline
    }
  },

  resetDemo() {
    const seed = buildSeedData();
    this.save(seed);
    return seed;
  },

  /* ---- Session ---- */
  getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setSession(user) {
    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department || '',
      rollNo: user.rollNo || ''
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    return safeUser;
  },

  clearSession() {
    localStorage.removeItem(SESSION_KEY);
  },

  requireAuth(expectedRole) {
    const session = this.getSession();
    if (!session) {
      window.location.href = 'index.html';
      return null;
    }
    if (expectedRole && session.role !== expectedRole) {
      window.location.href = session.role === 'faculty' ? 'faculty.html' : 'student.html';
      return null;
    }
    return session;
  },

  /* ---- AI Settings ---- */
  getAIConfig() {
    try {
      const raw = localStorage.getItem(AI_CONFIG_KEY);
      return raw ? JSON.parse(raw) : { provider: 'local', apiKey: '', model: 'gemini-2.0-flash' };
    } catch {
      return { provider: 'local', apiKey: '', model: 'gemini-2.0-flash' };
    }
  },

  saveAIConfig(cfg) {
    localStorage.setItem(AI_CONFIG_KEY, JSON.stringify(cfg));
  },

  /* ---- Auth Operations ---- */
  signUp({ name, email, password, role, department, rollNo }) {
    const db = this.load();
    const normEmail = email.trim().toLowerCase();
    if (db.users.some(u => u.email.toLowerCase() === normEmail)) {
      return { error: 'An account with this email already exists. Please sign in instead.' };
    }
    const newUser = {
      id: generateId(role === 'faculty' ? 'u-fac' : 'u-stu'),
      name: name.trim(),
      email: normEmail,
      passwordHash: hashPassword(password),
      role,
      department: (department || '').trim() || (role === 'faculty' ? 'Academic Faculty' : 'General Studies'),
      rollNo: (rollNo || '').trim() || (role === 'student' ? `ST-${Math.floor(1000 + Math.random() * 9000)}` : ''),
      createdAt: new Date().toISOString()
    };
    db.users.push(newUser);
    this.save(db);
    return { user: this.setSession(newUser) };
  },

  signIn({ email, password, role }) {
    const db = this.load();
    const normEmail = email.trim().toLowerCase();
    const user = db.users.find(u => u.email.toLowerCase() === normEmail);
    if (!user) {
      return { error: 'No account found with that email address.' };
    }
    if (role && user.role !== role) {
      return { error: `This email is registered as a ${user.role} account. Switch the role selector to sign in.` };
    }
    if (user.passwordHash !== hashPassword(password)) {
      return { error: 'Incorrect password. Please try again.' };
    }
    return { user: this.setSession(user) };
  },

  /* ---- Exams ---- */
  getExams() { return this.load().exams; },
  saveExam(exam) {
    const db = this.load();
    const idx = db.exams.findIndex(e => e.id === exam.id);
    if (idx >= 0) {
      db.exams[idx] = { ...db.exams[idx], ...exam };
    } else {
      db.exams.unshift(exam);
    }
    this.save(db);
    return exam;
  },
  deleteExam(examId) {
    const db = this.load();
    db.exams = db.exams.filter(e => e.id !== examId);
    this.save(db);
  },

  /* ---- Materials ---- */
  getMaterials() { return this.load().materials; },
  addMaterial(mat) {
    const db = this.load();
    db.materials.unshift(mat);
    this.save(db);
    return mat;
  },
  deleteMaterial(matId) {
    const db = this.load();
    db.materials = db.materials.filter(m => m.id !== matId);
    this.save(db);
  },

  /* ---- Attempts ---- */
  getAttempts() { return this.load().attempts; },
  addAttempt(attempt) {
    const db = this.load();
    db.attempts.unshift(attempt);
    this.save(db);
    return attempt;
  },

  /* ---- Students ---- */
  getStudents() {
    return this.load().users.filter(u => u.role === 'student');
  }
};
