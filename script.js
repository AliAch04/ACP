class PCACalculator {
    constructor() {
        this.data = null;
        this.meanCentered = null;
        this.covarianceMatrix = null;
        this.eigenvalues = null;
        this.eigenvectors = null;
        this.scores = null;
        this.explainedVariance = null;
        
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        document.getElementById('generateMatrix').addEventListener('click', () => this.generateMatrixInput());
        document.getElementById('calculatePCA').addEventListener('click', () => this.calculate());
        document.getElementById('loadExample1').addEventListener('click', () => this.loadIrisExample());
        document.getElementById('loadExample2').addEventListener('click', () => this.loadStudentExample());
        
        // Nouveaux boutons de remplissage
        document.getElementById('fillRandom').addEventListener('click', () => this.fillMatrix('random'));
        document.getElementById('fillZeros').addEventListener('click', () => this.fillMatrix(0));
        document.getElementById('fillOnes').addEventListener('click', () => this.fillMatrix(1));
        
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });
        
        this.generateMatrixInput();
    }

    showLoading(show) {
        const btn = document.getElementById('calculatePCA');
        if (show) {
            btn.disabled = true;
            btn.textContent = 'Calcul en cours...';
            btn.style.opacity = '0.7';
        } else {
            btn.disabled = false;
            btn.textContent = 'Calculer l\'ACP';
            btn.style.opacity = '1';
        }
    }

    generateMatrixInput() {
        const rows = parseInt(document.getElementById('rows').value);
        const cols = parseInt(document.getElementById('cols').value);
        
        // Avertissement pour les grandes matrices
        let warningHtml = '';
        if (rows * cols > 100) {
            warningHtml = '<div class="matrix-warning">⚠️ Matrice de grande taille (' + (rows * cols) + ' cellules). Le calcul peut prendre quelques secondes.</div>';
        }
        
        let html = warningHtml + '<div class="matrix-table-container"><table class="matrix-table">';
        
        // Ajouter les en-têtes de colonnes
        html += '<tr><th></th>';
        for (let j = 0; j < cols; j++) {
            html += `<th style="padding: 5px; font-size: 12px;">V${j + 1}</th>`;
        }
        html += '</tr>';
        
        // Ajouter les lignes avec numéros
        for (let i = 0; i < rows; i++) {
            html += '<tr>';
            html += `<td style="padding: 5px; font-weight: bold; font-size: 12px;">Obs${i + 1}</td>`;
            for (let j = 0; j < cols; j++) {
                html += `<td><input type="number" id="cell_${i}_${j}" value="${(Math.random() * 10).toFixed(2)}" step="any"></td>`;
            }
            html += '</tr>';
        }
        html += '</table></div>';
        
        document.getElementById('matrixInput').innerHTML = html;
    }

    fillMatrix(value) {
        const rows = parseInt(document.getElementById('rows').value);
        const cols = parseInt(document.getElementById('cols').value);
        
        for (let i = 0; i < rows; i++) {
            for (let j = 0; j < cols; j++) {
                const cell = document.getElementById(`cell_${i}_${j}`);
                if (cell) {
                    if (value === 'random') {
                        cell.value = (Math.random() * 20 - 10).toFixed(2);
                    } else {
                        cell.value = value;
                    }
                }
            }
        }
    }

    getMatrixFromInput() {
        const rows = parseInt(document.getElementById('rows').value);
        const cols = parseInt(document.getElementById('cols').value);
        const matrix = [];
        
        for (let i = 0; i < rows; i++) {
            const row = [];
            for (let j = 0; j < cols; j++) {
                const value = parseFloat(document.getElementById(`cell_${i}_${j}`).value);
                row.push(isNaN(value) ? 0 : value);
            }
            matrix.push(row);
        }
        
        return matrix;
    }

    calculate() {
        try {
            this.showLoading(true);
            
            // Utiliser setTimeout pour ne pas bloquer l'interface
            setTimeout(() => {
                try {
                    this.data = this.getMatrixFromInput();
                    
                    this.meanCenter();
                    this.calculateCovariance();
                    this.calculateEigenPowerMethod();
                    this.calculateScores();
                    this.displayResults();
                    
                    document.getElementById('results').style.display = 'block';
                    this.showLoading(false);
                } catch (error) {
                    console.error('Erreur détaillée:', error);
                    alert('Erreur lors du calcul: ' + error.message);
                    this.showLoading(false);
                }
            }, 100);
            
        } catch (error) {
            console.error('Erreur détaillée:', error);
            alert('Erreur lors du calcul: ' + error.message);
            this.showLoading(false);
        }
    }

    meanCenter() {
        const n = this.data.length;
        const p = this.data[0].length;
        
        const means = new Array(p).fill(0);
        for (let j = 0; j < p; j++) {
            for (let i = 0; i < n; i++) {
                means[j] += this.data[i][j];
            }
            means[j] /= n;
        }
        
        this.meanCentered = [];
        for (let i = 0; i < n; i++) {
            const row = [];
            for (let j = 0; j < p; j++) {
                row.push(this.data[i][j] - means[j]);
            }
            this.meanCentered.push(row);
        }
    }

    calculateCovariance() {
        const n = this.meanCentered.length;
        const p = this.meanCentered[0].length;
        
        // Ajouter une indication de progression pour les grandes matrices
        if (p > 10) {
            console.log('Calcul de la matrice de covariance ' + p + 'x' + p + '...');
        }
        
        this.covarianceMatrix = [];
        
        // Optimisation : calculer seulement la moitié supérieure (matrice symétrique)
        for (let i = 0; i < p; i++) {
            this.covarianceMatrix[i] = new Array(p).fill(0);
        }
        
        for (let i = 0; i < p; i++) {
            for (let j = i; j < p; j++) {  // Commencer à j=i pour la symétrie
                let sum = 0;
                for (let k = 0; k < n; k++) {
                    sum += this.meanCentered[k][i] * this.meanCentered[k][j];
                }
                const cov = sum / (n - 1);
                this.covarianceMatrix[i][j] = cov;
                this.covarianceMatrix[j][i] = cov;  // Exploiter la symétrie
            }
        }
    }

    // Méthode de la puissance pour calculer les valeurs/vecteurs propres
    calculateEigenPowerMethod() {
        const p = this.covarianceMatrix.length;
        const maxIter = 100;
        const tolerance = 1e-10;
        
        console.log('Calcul des valeurs propres pour matrice ' + p + 'x' + p + '...');
        
        this.eigenvalues = [];
        this.eigenvectors = [];
        
        let A = this.covarianceMatrix.map(row => [...row]);
        
        for (let k = 0; k < p; k++) {
            // Initialiser un vecteur aléatoire
            let v = new Array(p).fill(0).map(() => Math.random());
            let lambda = 0;
            
            // Méthode de la puissance
            for (let iter = 0; iter < maxIter; iter++) {
                // Multiplication matrice-vecteur
                let Av = new Array(p).fill(0);
                for (let i = 0; i < p; i++) {
                    for (let j = 0; j < p; j++) {
                        Av[i] += A[i][j] * v[j];
                    }
                }
                
                // Normalisation
                const norm = Math.sqrt(Av.reduce((sum, val) => sum + val * val, 0));
                if (norm < tolerance) break;
                
                const vNew = Av.map(val => val / norm);
                
                // Calcul de la valeur propre
                let AvNew = new Array(p).fill(0);
                for (let i = 0; i < p; i++) {
                    for (let j = 0; j < p; j++) {
                        AvNew[i] += A[i][j] * vNew[j];
                    }
                }
                lambda = vNew.reduce((sum, val, i) => sum + val * AvNew[i], 0);
                
                // Vérifier la convergence
                const diff = vNew.reduce((sum, val, i) => sum + Math.abs(val - v[i]), 0);
                v = vNew;
                
                if (diff < tolerance) break;
            }
            
            this.eigenvalues.push(lambda);
            
            // Stocker le vecteur propre (colonne)
            const eigenvector = [...v];
            this.eigenvectors.push(eigenvector);
            
            // Déflation de la matrice
            for (let i = 0; i < p; i++) {
                for (let j = 0; j < p; j++) {
                    A[i][j] -= lambda * v[i] * v[j];
                }
            }
        }
        
        // Transposer les vecteurs propres pour avoir le bon format
        this.eigenvectors = this.eigenvectors[0].map((_, i) => 
            this.eigenvectors.map(row => row[i])
        );
        
        // Trier par valeurs propres décroissantes
        const pairs = this.eigenvalues.map((val, i) => ({
            value: val,
            vector: this.eigenvectors.map(row => row[i])
        }));
        
        pairs.sort((a, b) => b.value - a.value);
        
        this.eigenvalues = pairs.map(p => p.value);
        this.eigenvectors = pairs[0].vector.map((_, i) => 
            pairs.map(p => p.vector[i])
        );
        
        // Calculer la variance expliquée
        const total = this.eigenvalues.reduce((a, b) => a + b, 0);
        this.explainedVariance = this.eigenvalues.map(val => ({
            value: val,
            proportion: val / total,
            cumulative: 0
        }));
        
        let cum = 0;
        this.explainedVariance.forEach((item) => {
            cum += item.proportion;
            item.cumulative = cum;
        });
        
        console.log('Calcul des valeurs propres terminé');
    }

    calculateScores() {
        const n = this.meanCentered.length;
        const p = this.meanCentered[0].length;
        
        console.log('Calcul des scores...');
        
        this.scores = [];
        for (let i = 0; i < n; i++) {
            const row = [];
            for (let j = 0; j < p; j++) {
                let sum = 0;
                for (let k = 0; k < p; k++) {
                    sum += this.meanCentered[i][k] * this.eigenvectors[k][j];
                }
                row.push(sum);
            }
            this.scores.push(row);
        }
    }

    displayResults() {
        this.displaySummary();
        this.displayEigenvalues();
        this.displayLoadings();
        this.displayScores();
        this.displayPlot();
    }

    displaySummary() {
        const html = `
            <div class="result-summary">
                <h3>Résumé de l'ACP</h3>
                <p><strong>Dimensions des données:</strong> ${this.data.length} observations × ${this.data[0].length} variables</p>
                <p><strong>Variance totale:</strong> ${this.eigenvalues.reduce((a, b) => a + b, 0).toFixed(4)}</p>
                <p><strong>Première composante:</strong> explique ${(this.explainedVariance[0].proportion * 100).toFixed(2)}% de la variance</p>
                <p><strong>Deuxième composante:</strong> explique ${(this.explainedVariance[1]?.proportion * 100 || 0).toFixed(2)}% de la variance</p>
                <p><strong>Variance cumulée (2 premières comp.):</strong> ${(this.explainedVariance[1]?.cumulative * 100 || 0).toFixed(2)}%</p>
            </div>
        `;
        document.getElementById('summary').innerHTML = html;
    }

    displayEigenvalues() {
        let html = '<table><tr><th>Composante</th><th>Valeur propre</th><th>% Variance</th><th>% Cumulé</th></tr>';
        
        this.explainedVariance.forEach((item, i) => {
            html += `<tr>
                <td>PC${i + 1}</td>
                <td>${item.value.toFixed(4)}</td>
                <td>${(item.proportion * 100).toFixed(2)}%</td>
                <td>${(item.cumulative * 100).toFixed(2)}%</td>
            </tr>`;
        });
        
        html += '</table>';
        document.getElementById('eigenvalues').innerHTML = html;
    }

    displayLoadings() {
        let html = '<div style="overflow-x: auto;"><table><tr><th>Variable</th>';
        for (let i = 0; i < this.eigenvectors[0].length; i++) {
            html += `<th>PC${i + 1}</th>`;
        }
        html += '</tr>';
        
        for (let i = 0; i < this.eigenvectors.length; i++) {
            html += `<tr><td>Var${i + 1}</td>`;
            for (let j = 0; j < this.eigenvectors[i].length; j++) {
                html += `<td>${this.eigenvectors[i][j].toFixed(4)}</td>`;
            }
            html += '</tr>';
        }
        
        html += '</table></div>';
        document.getElementById('loadings').innerHTML = html;
    }

    displayScores() {
        let html = '<div style="overflow-x: auto;"><table><tr><th>Observation</th>';
        for (let i = 0; i < this.scores[0].length; i++) {
            html += `<th>PC${i + 1}</th>`;
        }
        html += '</tr>';
        
        this.scores.forEach((row, i) => {
            html += `<tr><td>Obs${i + 1}</td>`;
            row.forEach(score => {
                html += `<td>${score.toFixed(4)}</td>`;
            });
            html += '</tr>';
        });
        
        html += '</table></div>';
        document.getElementById('scores').innerHTML = html;
    }

    displayPlot() {
        try {
            const pc1 = this.scores.map(row => row[0]);
            const pc2 = this.scores.map(row => row[1] || 0);
            
            const trace = {
                x: pc1,
                y: pc2,
                mode: 'markers+text',
                type: 'scatter',
                text: pc1.map((_, i) => `Obs${i + 1}`),
                textposition: 'top center',
                marker: { size: 12 }
            };
            
            const layout = {
                title: 'Projection des observations sur PC1 et PC2',
                xaxis: {
                    title: `PC1 (${(this.explainedVariance[0].proportion * 100).toFixed(1)}%)`
                },
                yaxis: {
                    title: `PC2 (${(this.explainedVariance[1]?.proportion * 100 || 0).toFixed(1)}%)`
                },
                hovermode: 'closest'
            };
            
            if (typeof Plotly !== 'undefined') {
                Plotly.newPlot('pcaPlot', [trace], layout);
            } else {
                document.getElementById('pcaPlot').innerHTML = '<p style="padding: 20px; text-align: center;">Plotly non disponible. Graphique désactivé.</p>';
            }
        } catch (error) {
            console.error('Erreur Plotly:', error);
            document.getElementById('pcaPlot').innerHTML = '<p style="padding: 20px; text-align: center;">Erreur lors de la création du graphique.</p>';
        }
    }

    switchTab(tabId) {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        
        document.querySelector(`[data-tab="${tabId}"]`).classList.add('active');
        document.getElementById(tabId).classList.add('active');
    }

    loadIrisExample() {
        document.getElementById('rows').value = 5;
        document.getElementById('cols').value = 4;
        this.generateMatrixInput();
        
        const irisData = [
            [5.1, 3.5, 1.4, 0.2],
            [4.9, 3.0, 1.4, 0.2],
            [4.7, 3.2, 1.3, 0.2],
            [4.6, 3.1, 1.5, 0.2],
            [5.0, 3.6, 1.4, 0.2]
        ];
        
        setTimeout(() => {
            irisData.forEach((row, i) => {
                row.forEach((val, j) => {
                    const cell = document.getElementById(`cell_${i}_${j}`);
                    if (cell) cell.value = val;
                });
            });
        }, 100);
    }

    loadStudentExample() {
        document.getElementById('rows').value = 6;
        document.getElementById('cols').value = 3;
        this.generateMatrixInput();
        
        const studentData = [
            [15, 12, 18],
            [12, 14, 15],
            [18, 16, 17],
            [10, 11, 13],
            [14, 15, 16],
            [16, 13, 14]
        ];
        
        setTimeout(() => {
            studentData.forEach((row, i) => {
                row.forEach((val, j) => {
                    const cell = document.getElementById(`cell_${i}_${j}`);
                    if (cell) cell.value = val;
                });
            });
        }, 100);
    }
}

// Initialiser l'application
document.addEventListener('DOMContentLoaded', () => {
    new PCACalculator();
});
