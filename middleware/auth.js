const authRequired = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    next();
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.session.user) {
            return res.redirect('/login');
        }
        
        if (!roles.includes(req.session.user.role)) {
            return res.status(403).render('error', {
                title: 'Akses Ditolak',
                message: 'Anda tidak memiliki akses ke halaman ini'
            });
        }
        
        next();
    };
};

const checkProcurementEditable = (req, res, next) => {
    next();
};

module.exports = {
    authRequired,
    authorize,
    checkProcurementEditable
};
