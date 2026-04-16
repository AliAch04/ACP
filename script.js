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
        
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });
        
        // Initialize with default matrix
        this.generateMatrixInput();
    }

    generateMatrixInput() {
        const rows = parseInt(document.getElementById('rows').value);
        const cols = parseInt(document.getElementById('cols').value);
        
        let html = '<table class="matrix-table">';
        for (let i = 0; i < rows; i++) {
            html += '<tr>';
            for (let j = 0; j < cols; j++) {
                html += `<td><input type="number" id="cell_${i}_${j}" value="${(Math.random() * 10).toFixed(2)}" step="any"></td>`;
            }
            html += '</tr>';
        }
        html += '</table>';
        
        document.getElementById('matrixInput').innerHTML = html;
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
            this.data = this.getMatrixFromInput();
            
            // 1. Centrer les données (soustraire la moyenne)
            this.meanCenter();
            
            // 2. Calculer la matrice de covariance
            this.calculateCovariance();
            
            // 3. Calculer les valeurs et vecteurs propres
            this.calculateEigen();
            
            // 4. Calculer les scores
            this.calculateScores();
            
            // 5. Afficher les résultats
            this.displayResults();
            
            document.getElementById('results').style.display = 'block';
        } catch (error) {
            alert('Erreur lors du calcul: ' + error.message);
        }
    }

    meanCenter() {
        const n = this.data.length;
        const p = this.data[0].length;
        
        // Calculer les moyennes par colonne
        const means = new Array(p).fill(0);
        for (let j = 0; j < p; j++) {
            for (let i = 0; i < n; i++) {
                means[j] += this.data[i][j];
            }
            means[j] /= n;
        }
        
        // Centrer les données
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
        
        this.covarianceMatrix = [];
        for (let i = 0; i < p; i++) {
            const row = [];
            for (let j = 0; j < p; j++) {
                let sum = 0;
                for (let k = 0; k < n; k++) {
                    sum += this.meanCentered[k][i] * this.meanCentered[k][j];
                }
                row.push(sum / (n - 1));
            }
            this.covarianceMatrix.push(row);
        }
    }

    calculateEigen() {
        // Utiliser numeric.js pour le calcul des valeurs/vecteurs propres
        const result = numeric.eig(this.covarianceMatrix);
        
        this.eigenvalues = result.lambda.x;
        this.eigenvectors = result.E.x;
        
        // Trier par ordre décroissant des valeurs propres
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
        this.explainedVariance.forEach((item, i) => {
            cum += item.proportion;
            item.cumulative = cum;
        });
    }

    calculateScores() {
        // Scores = X_centered * eigenvectors
        const n = this.meanCentered.length;
        const p = this.meanCentered[0].length;
        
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
                <p><strong>Deuxième composante:</strong> explique ${(this.explainedVariance[1].proportion * 100).toFixed(2)}% de la variance</p>
                <p><strong>Variance cumulée (2 premières comp.):</strong> ${(this.explainedVariance[1].cumulative * 100).toFixed(2)}%</p>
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
        let html = '<table><tr><th>Variable</th>';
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
        
        html += '</table>';
        document.getElementById('loadings').innerHTML = html;
    }

    displayScores() {
        let html = '<table><tr><th>Observation</th>';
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
        
        html += '</table>';
        document.getElementById('scores').innerHTML = html;
    }

    displayPlot() {
        const pc1 = this.scores.map(row => row[0]);
        const pc2 = this.scores.map(row => row[1]);
        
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
                title: `PC2 (${(this.explainedVariance[1].proportion * 100).toFixed(1)}%)`
            },
            hovermode: 'closest'
        };
        
        Plotly.newPlot('pcaPlot', [trace], layout);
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
        
        irisData.forEach((row, i) => {
            row.forEach((val, j) => {
                document.getElementById(`cell_${i}_${j}`).value = val;
            });
        });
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
        
        studentData.forEach((row, i) => {
            row.forEach((val, j) => {
                document.getElementById(`cell_${i}_${j}`).value = val;
            });
        });
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new PCACalculator();
});
