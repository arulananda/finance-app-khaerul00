// ===== CORE APPLICATION MODULES =====

// Authentication Module
const Auth = {
    currentUser: null,

    // Check if user is logged in
    checkAuth: function() {
        const savedUser = localStorage.getItem('currentUser');
        if (!savedUser && window.location.pathname.includes('dashboard.html')) {
            window.location.href = 'index.html';
            return null;
        }
        this.currentUser = savedUser ? JSON.parse(savedUser) : null;
        return this.currentUser;
    },

    // Login function
    login: function() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const errorElement = document.getElementById('loginError');

        // Initialize database if not exists
        Database.init();

        const users = JSON.parse(localStorage.getItem('financeUsers'));
        const user = users.find(u => u.username === username && u.password === password);

        if (user) {
            this.currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));
            errorElement.style.display = 'none';
            
            Utils.showNotification('✅ Login berhasil! Mengarahkan ke dashboard...', 'success');
            
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1500);
        } else {
            errorElement.style.display = 'block';
            Utils.showNotification('❌ Username atau password salah!', 'error');
        }
    },

    // Logout function
    logout: function() {
        this.currentUser = null;
        localStorage.removeItem('currentUser');
        Utils.showNotification('👋 Logout berhasil!', 'success');
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    }
};

// Dashboard Module
const Dashboard = {
    // Initialize dashboard
    init: function() {
        const user = Auth.checkAuth();
        if (!user) return;

        this.updateUserInfo(user);
        this.loadQuickStats();
        this.setupEventListeners();
        
        // Set default period
        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        document.getElementById('period').value = `${year}-${month}`;

        console.log('📊 Dashboard initialized for:', user.name);
    },

    // Update user information
    updateUserInfo: function(user) {
        document.getElementById('userGreeting').textContent = `Halo, ${user.name}!`;
        document.getElementById('welcomeMessage').textContent = 
            `Selamat datang ${user.name}! Mulai analisis keuangan perusahaan Anda.`;
    },

    // Load quick statistics
    loadQuickStats: function() {
        const stats = Database.getUserStats();
        const quickStatsElement = document.getElementById('quickStats');
        
        if (!quickStatsElement) return;

        quickStatsElement.innerHTML = `
            <div class="stat-item">
                <div class="stat-value">${stats.totalAnalysis}</div>
                <div class="stat-label">Total Analisis</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${stats.totalCompanies}</div>
                <div class="stat-label">Perusahaan</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${stats.avgMargin}%</div>
                <div class="stat-label">Rata-rata Margin</div>
            </div>
        `;
    },

    // Show specific tab
    showTab: function(tabName) {
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // Remove active from all buttons
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        // Show selected tab
        document.getElementById(tabName + 'Tab').classList.add('active');
        event.currentTarget.classList.add('active');

        // Load tab-specific content
        switch(tabName) {
            case 'history':
                History.load();
                break;
            case 'reports':
                Reports.load();
                break;
        }
    },

    // Setup event listeners
    setupEventListeners: function() {
        // Enter key support in analysis form
        const analysisInputs = document.querySelectorAll('#analysisForm input');
        analysisInputs.forEach(input => {
            input.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    Analysis.calculate();
                }
            });
        });

        // Input validation
        document.getElementById('revenue')?.addEventListener('input', function(e) {
            if (this.value < 0) this.value = 0;
        });

        document.getElementById('cogs')?.addEventListener('input', function(e) {
            if (this.value < 0) this.value = 0;
        });

        document.getElementById('expenses')?.addEventListener('input', function(e) {
            if (this.value < 0) this.value = 0;
        });
    }
};

// Analysis Module
const Analysis = {
    currentAnalysis: null,

    // Calculate financial analysis
    calculate: function() {
        const companyName = document.getElementById('companyName').value;
        const revenue = parseFloat(document.getElementById('revenue').value) || 0;
        const cogs = parseFloat(document.getElementById('cogs').value) || 0;
        const expenses = parseFloat(document.getElementById('expenses').value) || 0;
        const assets = parseFloat(document.getElementById('assets').value) || 0;
        const period = document.getElementById('period').value;

        // Validation
        if (!companyName) {
            Utils.showNotification('⚠️ Harap isi nama perusahaan!', 'warning');
            return;
        }

        if (revenue === 0) {
            Utils.showNotification('⚠️ Harap isi jumlah pendapatan!', 'warning');
            return;
        }

        // Calculations
        const grossProfit = revenue - cogs;
        const netProfit = grossProfit - expenses;
        const grossMargin = revenue > 0 ? ((grossProfit / revenue) * 100).toFixed(2) : 0;
        const netMargin = revenue > 0 ? ((netProfit / revenue) * 100).toFixed(2) : 0;
        const roa = assets > 0 ? ((netProfit / assets) * 100).toFixed(2) : 0;

        // Store current analysis
        this.currentAnalysis = {
            companyName,
            period,
            revenue,
            cogs,
            expenses,
            assets,
            grossProfit,
            netProfit,
            grossMargin,
            netMargin,
            roa
        };

        // Display results
        this.displayResults();
        Utils.showNotification('✅ Analisis berhasil! Lihat hasil di bawah.', 'success');
    },

    // Display calculation results
    displayResults: function() {
        const data = this.currentAnalysis;
        const metricsGrid = document.getElementById('metricsGrid');
        
        metricsGrid.innerHTML = `
            <div class="metric-card">
                <h4>Laba Kotor</h4>
                <div class="metric-value">${Utils.formatRupiah(data.grossProfit)}</div>
                <small>Margin: ${data.grossMargin}%</small>
            </div>
            <div class="metric-card">
                <h4>Laba Bersih</h4>
                <div class="metric-value">${Utils.formatRupiah(data.netProfit)}</div>
                <small>Margin: ${data.netMargin}%</small>
            </div>
            <div class="metric-card">
                <h4>ROA</h4>
                <div class="metric-value">${data.roa}%</div>
                <small>Return on Assets</small>
            </div>
            <div class="metric-card">
                <h4>Efisiensi</h4>
                <div class="metric-value" style="color: ${data.netMargin > 15 ? '#27ae60' : data.netMargin > 5 ? '#f39c12' : '#e74c3c'}">
                    ${data.netMargin > 15 ? 'Tinggi' : data.netMargin > 5 ? 'Sedang' : 'Rendah'}
                </div>
                <small>Tingkat Profitabilitas</small>
            </div>
        `;

        // Update interpretation
        this.updateInterpretation();
        
        // Create chart
        Charts.createFinancialChart(data);
        
        // Show results section
        document.getElementById('resultsSection').style.display = 'block';
        
        // Scroll to results
        document.getElementById('resultsSection').scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
    },

    // Update interpretation section
    updateInterpretation: function() {
        const data = this.currentAnalysis;
        const interpretation = document.getElementById('interpretationContent');
        let html = '';
        
        const netMargin = parseFloat(data.netMargin);
        const roa = parseFloat(data.roa);

        // Net Margin Analysis
        if (netMargin > 20) {
            html += '<p>✅ <strong>Profitabilitas Excellent:</strong> Margin laba bersih di atas 20% menunjukkan kinerja yang sangat baik.</p>';
        } else if (netMargin > 15) {
            html += '<p>👍 <strong>Profitabilitas Baik:</strong> Margin laba bersih 15-20% menunjukkan kinerja yang sehat.</p>';
        } else if (netMargin > 10) {
            html += '<p>⚠️ <strong>Profitabilitas Cukup:</strong> Margin 10-15% masih baik tetapi ada ruang untuk improvement.</p>';
        } else if (netMargin > 5) {
            html += '<p>🔶 <strong>Perhatian:</strong> Margin 5-10% menunjukkan perlunya efisiensi operasional.</p>';
        } else if (netMargin > 0) {
            html += '<p>❌ <strong>Kritis:</strong> Margin di bawah 5% membutuhkan evaluasi menyeluruh.</p>';
        } else {
            html += '<p>💀 <strong>Rugi:</strong> Perusahaan mengalami kerugian operasional.</p>';
        }

        // ROA Analysis
        if (roa > 15) {
            html += '<p>✅ <strong>Efisiensi Aset Sangat Baik:</strong> ROA di atas 15% menunjukkan penggunaan aset yang optimal.</p>';
        } else if (roa > 10) {
            html += '<p>👍 <strong>Efisiensi Aset Baik:</strong> ROA 10-15% menunjukkan manajemen aset yang efektif.</p>';
        } else if (roa > 5) {
            html += '<p>⚠️ <strong>Efisiensi Aset Cukup:</strong> ROA 5-10% masih dalam batas wajar.</p>';
        } else {
            html += '<p>🔶 <strong>Perhatian:</strong> ROA di bawah 5% menunjukkan perlunya optimasi penggunaan aset.</p>';
        }

        // Recommendations
        html += '<div class="recommendations" style="margin-top: 20px; padding: 15px; background: #e8f4ff; border-radius: 8px;">';
        html += '<strong>💡 Rekomendasi:</strong><br>';
        
        if (netMargin < 10) {
            html += '- Tingkatkan efisiensi operasional<br>';
            html += '- Optimalkan pengelolaan persediaan dan piutang<br>';
            html += '- Lakukan analisis break-even point<br>';
            html += '- Pertimbangkan strategi pricing yang lebih baik<br>';
        } else {
            html += '- Pertahankan kinerja yang baik<br>';
            html += '- Eksplorasi peluang ekspansi bisnis<br>';
            html += '- Optimalkan struktur modal<br>';
            html += '- Tingkatkan investasi pada aset produktif<br>';
        }
        
        html += '</div>';

        interpretation.innerHTML = html;
    },

    // Save analysis to history
    save: function() {
        if (!this.currentAnalysis) {
            Utils.showNotification('⚠️ Tidak ada data analisis untuk disimpan!', 'warning');
            return;
        }

        const success = Database.saveAnalysis(this.currentAnalysis);
        
        if (success) {
            Utils.showNotification('💾 Analisis berhasil disimpan ke riwayat!', 'success');
            Dashboard.loadQuickStats();
            this.resetForm();
        } else {
            Utils.showNotification('❌ Gagal menyimpan analisis!', 'error');
        }
    },

    // Reset analysis form
    resetForm: function() {
        document.getElementById('companyName').value = '';
        document.getElementById('revenue').value = '';
        document.getElementById('cogs').value = '';
        document.getElementById('expenses').value = '';
        document.getElementById('assets').value = '';
        document.getElementById('resultsSection').style.display = 'none';
        this.currentAnalysis = null;
        
        Utils.showNotification('🔄 Form telah direset!', 'info');
    }
};

// History Module
const History = {
    // Load and display history
    load: function() {
        const userHistory = Database.getUserAnalysis();
        const historyList = document.getElementById('historyList');
        
        if (!historyList) return;

        if (userHistory.length === 0) {
            historyList.innerHTML = `
                <div class="history-item" style="text-align: center;">
                    <p style="color: var(--gray); margin-bottom: 10px;">📝 Belum ada riwayat analisis</p>
                    <p style="color: var(--gray-light); font-size: 14px;">
                        Analisis keuangan pertama Anda akan muncul di sini
                    </p>
                </div>
            `;
            return;
        }

        historyList.innerHTML = userHistory.map(analysis => `
            <div class="history-item">
                <div class="history-header">
                    <span class="history-company">${analysis.companyName}</span>
                    <span class="history-period">${Utils.formatPeriod(analysis.period)}</span>
                </div>
                
                <div class="history-metrics">
                    <div class="history-metric">
                        <span>${Utils.formatRupiah(analysis.revenue)}</span>
                        <small>Pendapatan</small>
                    </div>
                    <div class="history-metric">
                        <span>${Utils.formatRupiah(analysis.netProfit)}</span>
                        <small>Laba Bersih</small>
                    </div>
                    <div class="history-metric">
                        <span style="color: ${analysis.netMargin > 15 ? '#27ae60' : analysis.netMargin > 5 ? '#f39c12' : '#e74c3c'}">
                            ${analysis.netMargin}%
                        </span>
                        <small>Margin</small>
                    </div>
                </div>
                
                <div class="history-actions">
                    <button class="btn btn-primary" onclick="History.view(${analysis.id})" style="padding: 6px 12px; font-size: 12px;">
                        <span class="btn-icon">👁️</span> Lihat
                    </button>
                    <button class="btn btn-danger" onclick="History.delete(${analysis.id})" style="padding: 6px 12px; font-size: 12px;">
                        <span class="btn-icon">🗑️</span> Hapus
                    </button>
                </div>
                
                <div style="margin-top: 8px; font-size: 12px; color: var(--gray);">
                    ${new Date(analysis.timestamp).toLocaleString('id-ID')}
                </div>
            </div>
        `).join('');
    },

    // Search history
    search: function() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const userHistory = Database.getUserAnalysis();
        const historyList = document.getElementById('historyList');
        
        const filteredHistory = userHistory.filter(analysis => 
            analysis.companyName.toLowerCase().includes(searchTerm) ||
            analysis.period.includes(searchTerm)
        );

        if (filteredHistory.length === 0) {
            historyList.innerHTML = `
                <div class="history-item" style="text-align: center;">
                    <p style="color: var(--gray);">🔍 Tidak ditemukan analisis dengan kata kunci "${searchTerm}"</p>
                </div>
            `;
            return;
        }

        historyList.innerHTML = filteredHistory.map(analysis => `
            <div class="history-item">
                <div class="history-header">
                    <span class="history-company">${analysis.companyName}</span>
                    <span class="history-period">${Utils.formatPeriod(analysis.period)}</span>
                </div>
                
                <div class="history-metrics">
                    <div class="history-metric">
                        <span>${Utils.formatRupiah(analysis.revenue)}</span>
                        <small>Pendapatan</small>
                    </div>
                    <div class="history-metric">
                        <span>${Utils.formatRupiah(analysis.netProfit)}</span>
                        <small>Laba Bersih</small>
                    </div>
                    <div class="history-metric">
                        <span>${analysis.netMargin}%</span>
                        <small>Margin</small>
                    </div>
                </div>
            </div>
        `).join('');
    },

    // View analysis details
    view: function(analysisId) {
        const userHistory = Database.getUserAnalysis();
        const analysis = userHistory.find(a => a.id === analysisId);
        
        if (analysis) {
            // Switch to analysis tab
            Dashboard.showTab('analysis');
            
            // Fill form with analysis data
            document.getElementById('companyName').value = analysis.companyName;
            document.getElementById('period').value = analysis.period;
            document.getElementById('revenue').value = analysis.revenue;
            document.getElementById('cogs').value = analysis.cogs;
            document.getElementById('expenses').value = analysis.expenses;
            document.getElementById('assets').value = analysis.assets || '';
            
            // Calculate and show results
            setTimeout(() => {
                Analysis.calculate();
                Utils.showNotification('📊 Data analisis berhasil dimuat!', 'success');
            }, 500);
        }
    },

    // Delete analysis
    delete: function(analysisId) {
        if (confirm('Apakah Anda yakin ingin menghapus analisis ini?')) {
            Database.deleteAnalysis(analysisId);
            this.load();
            Dashboard.loadQuickStats();
            Utils.showNotification('🗑️ Analisis berhasil dihapus!', 'success');
        }
    },

    // Clear all history
    clearAll: function() {
        if (confirm('Apakah Anda yakin ingin menghapus SEMUA riwayat analisis? Tindakan ini tidak dapat dibatalkan!')) {
            Database.clearUserAnalysis();
            this.load();
            Dashboard.loadQuickStats();
            Utils.showNotification('🗑️ Semua riwayat berhasil dihapus!', 'success');
        }
    }
};

// Reports Module
const Reports = {
    // Load reports
    load: function() {
        Charts.createProfitabilityChart();
        Charts.createMarginDistributionChart();
    },

    // Export to PDF
    exportPDF: function() {
        Utils.showNotification('📊 Fitur export PDF akan segera hadir!', 'info');
    },

    // Export to Excel
    exportExcel: function() {
        const csvData = Database.exportUserData('csv');
        const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        link.setAttribute('href', url);
        link.setAttribute('download', `finance-analysis-${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        Utils.showNotification('✅ Data berhasil diexport ke CSV!', 'success');
    }
};

// Utility Functions
const Utils = {
    // Format Rupiah currency
    formatRupiah: function(angka) {
        return 'Rp ' + angka.toLocaleString('id-ID');
    },

    // Format period display
    formatPeriod: function(period) {
        if (!period) return '-';
        const [year, month] = period.split('-');
        const monthNames = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
    },

    // Show notification
    showNotification: function(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(notif => notif.remove());

        // Create notification element
        const notification = document.getElementById('notification');
        if (!notification) return;

        // Set content and style
        notification.textContent = message;
        notification.className = 'notification';
        
        // Add icon and set color based on type
        const icon = type === 'success' ? '✅' : 
                     type === 'error' ? '❌' : 
                     type === 'warning' ? '⚠️' : 'ℹ️';
        
        notification.innerHTML = `
            <div style="display: flex; align-items: center; gap: 10px;">
                <span style="font-size: 1.2em;">${icon}</span>
                <span>${message}</span>
            </div>
        `;
        
        // Set background color
        notification.style.background = type === 'success' ? '#27ae60' : 
                                      type === 'error' ? '#e74c3c' : 
                                      type === 'warning' ? '#f39c12' : '#3498db';

        // Show notification
        notification.classList.add('show');
        
        // Auto remove after 4 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.innerHTML = '';
                }
            }, 300);
        }, 4000);
    },

    // Show loading
    showLoading: function(message) {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.querySelector('p').textContent = message;
            overlay.style.display = 'flex';
        }
    },

    // Hide loading
    hideLoading: function() {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    }
};

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 FinanceAnalytics Application Started!');
    
    // Check authentication for dashboard pages
    if (window.location.pathname.includes('dashboard.html')) {
        Auth.checkAuth();
    }
});