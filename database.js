// ===== DATABASE MANAGEMENT =====

const Database = {
    // Initialize database with default data
    init: function() {
        // Initialize users if not exists
        if (!localStorage.getItem('financeUsers')) {
            const defaultUsers = [
                { 
                    username: 'khaerul', 
                    password: '123', 
                    name: 'Khaerul Ananda', 
                    role: 'mahasiswa',
                    email: 'khaerul@example.com',
                    createdAt: new Date().toISOString()
                },
                { 
                    username: 'admin', 
                    password: 'admin', 
                    name: 'Administrator', 
                    role: 'admin',
                    email: 'admin@financeapp.com',
                    createdAt: new Date().toISOString()
                }
            ];
            localStorage.setItem('financeUsers', JSON.stringify(defaultUsers));
        }

        // Initialize analysis history if not exists
        if (!localStorage.getItem('financeAnalysis')) {
            localStorage.setItem('financeAnalysis', JSON.stringify([]));
        }

        console.log('🗃️ Database initialized successfully!');
    },

    // Get all analysis data for current user
    getUserAnalysis: function() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) return [];

        const allAnalysis = JSON.parse(localStorage.getItem('financeAnalysis')) || [];
        return allAnalysis.filter(analysis => analysis.user === currentUser.username);
    },

    // Save analysis data
    saveAnalysis: function(analysisData) {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) return false;

        // Add user and metadata
        analysisData.user = currentUser.username;
        analysisData.id = analysisData.id || Date.now();
        analysisData.timestamp = analysisData.timestamp || new Date().toISOString();

        let allAnalysis = JSON.parse(localStorage.getItem('financeAnalysis')) || [];
        allAnalysis.unshift(analysisData);
        
        // Keep only last 100 records per user
        const userAnalysis = allAnalysis.filter(a => a.user === currentUser.username);
        if (userAnalysis.length > 100) {
            allAnalysis = allAnalysis.filter(a => a.user !== currentUser.username)
                .concat(userAnalysis.slice(0, 100));
        }

        localStorage.setItem('financeAnalysis', JSON.stringify(allAnalysis));
        return true;
    },

    // Delete analysis by ID
    deleteAnalysis: function(analysisId) {
        let allAnalysis = JSON.parse(localStorage.getItem('financeAnalysis')) || [];
        allAnalysis = allAnalysis.filter(analysis => analysis.id !== analysisId);
        localStorage.setItem('financeAnalysis', JSON.stringify(allAnalysis));
        return true;
    },

    // Clear all analysis for current user
    clearUserAnalysis: function() {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) return false;

        let allAnalysis = JSON.parse(localStorage.getItem('financeAnalysis')) || [];
        allAnalysis = allAnalysis.filter(analysis => analysis.user !== currentUser.username);
        localStorage.setItem('financeAnalysis', JSON.stringify(allAnalysis));
        return true;
    },

    // Get user statistics
    getUserStats: function() {
        const userAnalysis = this.getUserAnalysis();
        
        if (userAnalysis.length === 0) {
            return {
                totalAnalysis: 0,
                totalCompanies: 0,
                avgMargin: 0,
                bestMargin: 0
            };
        }

        const companies = [...new Set(userAnalysis.map(a => a.companyName))];
        const margins = userAnalysis.map(a => parseFloat(a.netMargin || 0)).filter(m => !isNaN(m));
        const avgMargin = margins.length > 0 ? (margins.reduce((a, b) => a + b, 0) / margins.length).toFixed(1) : 0;
        const bestMargin = margins.length > 0 ? Math.max(...margins).toFixed(1) : 0;

        return {
            totalAnalysis: userAnalysis.length,
            totalCompanies: companies.length,
            avgMargin: avgMargin,
            bestMargin: bestMargin
        };
    },

    // Export user data
    exportUserData: function(format = 'json') {
        const userAnalysis = this.getUserAnalysis();
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));

        if (format === 'json') {
            return JSON.stringify({
                user: currentUser,
                analysis: userAnalysis,
                exportDate: new Date().toISOString(),
                totalRecords: userAnalysis.length
            }, null, 2);
        } else if (format === 'csv') {
            // CSV headers
            const headers = ['Perusahaan', 'Periode', 'Pendapatan', 'HPP', 'Biaya', 'Laba_Bersih', 'Margin', 'Tanggal'];
            
            // CSV data
            const csvData = userAnalysis.map(a => [
                `"${a.companyName}"`,
                a.period,
                a.revenue,
                a.cogs,
                a.expenses,
                a.netProfit,
                a.netMargin,
                new Date(a.timestamp).toLocaleDateString('id-ID')
            ]);
            
            return [headers, ...csvData].map(row => row.join(',')).join('\n');
        }
    }
};

// Initialize database when script loads
Database.init();