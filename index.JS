const express = require('express');
const layout = require('express-ejs-layouts');
const fileUpload = require('express-fileupload');
const mysql = require('mysql')
const path = require('path')
const session = require('express-session')
const bcrypt = require('bcrypt');
const saltRounds = 10;



const app = express();
app.use(layout)
app.use(express.json())
const port = 3000;

// Configure middleware to parse form data
app.use(express.urlencoded({ extended: true }));
app.set('view engine', 'ejs'); // Set EJS as the template engine
app.use(express.static('static'))
app.use('/static/upload', express.static(path.join(process.cwd(), 'upload')));
app.use(session({
    secret: "Geita2026@Arch",
    saveUninitialized: false,
    resave: false,
    cookie: {
        secure: false, // true ONLY if HTTPS
        httpOnly: true,
        maxAge: 1000 * 60 * 60 * 24 // 1 day
    }
}))

app.use(fileUpload())

let url = "http://localhost:3000/upload/"



async function getAdminFromToken(encryptedUser) {
    if (!encryptedUser) return null;
    let user_phone;
    try {
        user_phone = decrypt(decodeURIComponent(encryptedUser));
    } catch (err) {
        return null;
    }
    const rows = await query("SELECT * FROM user WHERE phone = ?", [user_phone]);
    if (rows.length === 0) return null;
    return rows[0];
}

const conn = mysql.createConnection({
    host: 'localhost',
    database: 'archive_db',
    user: 'root',
    password: ''
})

//Tabnine|Edit|Test|explain|Document
app.get('/', (req, res) => {
    let result = {}
    result.response = ""
    res.render('index', result);
})

// Serve the login form page
app.get('/login', (req, res) => {
    let result = {}
    result.response = ""
    res.render('index', result);
});


app.get('/register', (req, res) => {
    res.render('Register')
})

function checkLogin(req, res, next) {
    if (req.session && req.session.user_id) {
        next()
    }
    else {
        res.redirect('/')
    }
}

// Handle the POST request from the login form
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    let result = {}

    conn.query("SELECT * FROM user WHERE email = ? AND password = ?;", [username, password], (err, rows) => {
        if (err) throw err

        if (rows.length > 0) {
            req.session.user_id = rows[0].id
            req.session.email = rows[0].email
            req.session.phone = rows[0].phone
            req.session.first_name = rows[0].first_name
            req.session.last_name = rows[0].last_name

            req.session.save(() => {
                res.redirect('/dashboard');
            })


        } else {
            result.response = "not found";
            res.render('index', result)
        }
    })


});


app.get('/dashboard', checkLogin, (req, res) => {
    console.log(req.session.email);

    let result = {}
    result.full_name = req.session.first_name + " " + req.session.last_name
    result.response = ""
    res.render('dashboard', result)
})


app.post('/register', (req, res) => {
    let { courtName, caseType, caseNumber, parties, documentType, boxNumber, issuedDate, issuedBy, department, returnedDate, status } = req.body;
    console.log(req.body);
    console.log(req.files);
    let fileDocument = req.files.document
    let uniqueChar = (new Date()).getFullYear() + "" + (new Date()).getMonth() + "" + (new Date()).getDate() + (new Date()).getMilliseconds();

    let uploadFile = __dirname + "/static/upload/" + uniqueChar + "" + req.files.document.name;

    fileDocument.mv(uploadFile, function (err) {
        let fileUrl = url + "" + uniqueChar + "" + req.files.document.name
        conn.query("INSERT INTO `archive_table`(`case_name`, `case_type`, `case_no`, `case_parties`, `doc_type`, `file_upload`, `box_no`, `issued_date`, `issuied_by`, `derpatment_requesting`, `returned_date`, `doc_status`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [courtName, caseType, caseNumber, parties, documentType, fileUrl, boxNumber, issuedDate, issuedBy, department, returnedDate, status], (err) => {
                if (err) throw err
                res.send("Successfully Registered")

            })


    })

})

// Query data From the database
app.get('/view-data', (req, res) => {
    let result = {
        cases: new Array()
    }
    conn.query("SELECT * FROM archive_table ORDER BY ID DESC;", (err, rows) => {
        if (err) throw err

        for (let index = 0; index < rows.length; index++) {
            let casey = {};
            casey.id = rows[index].id
            casey.case_name = rows[index].case_name
            casey.case_type = rows[index].case_type
            casey.case_no = rows[index].case_no
            casey.case_parties = rows[index].case_parties
            casey.doc_type = rows[index].doc_type
            casey.file_upload = rows[index].file_upload
            casey.box_no = rows[index].box_no
            casey.issued_date = rows[index].issued_date
            casey.issuied_by = rows[index].issuied_by
            casey.derpatment_requesting = rows[index].derpatment_requesting
            casey.returned_date = rows[index].returned_date
            casey.doc_status = rows[index].doc_status
            casey.created_at = rows[index].created_at
            result.cases.push(casey)
        }
        console.log(rows);
        result.response = ""
        res.render('query', result)

    })

})

// Query For Data Deletion
app.post('/delete', (req, res) => {
    let { id } = req.body
    let result = {
        cases: new Array()
    }
    console.log(req.body);
    conn.query("DELETE FROM `archive_table` WHERE `id` = ?;", [id], (err) => {
        if (err) throw err
        conn.query("SELECT * FROM archive_table ORDER BY ID DESC;", (err, rows) => {
            if (err) throw err

            for (let index = 0; index < rows.length; index++) {
                let casey = {};
                casey.id = rows[index].id
                casey.case_name = rows[index].case_name
                casey.case_type = rows[index].case_type
                casey.case_no = rows[index].case_no
                casey.case_parties = rows[index].case_parties
                casey.doc_type = rows[index].doc_type
                casey.file_upload = rows[index].file_upload
                casey.box_no = rows[index].box_no
                casey.issued_date = rows[index].issued_date
                casey.issuied_by = rows[index].issuied_by
                casey.derpatment_requesting = rows[index].derpatment_requesting
           
           
           
                casey.returned_date = rows[index].returned_date
                casey.doc_status = rows[index].doc_status
                casey.created_at = rows[index].created_at
                result.cases.push(casey)
            }
            console.log(rows);
            result.response = "deleted"
            res.render('query', result)

        })
    })

})


app.post('/api/users/add', checkLogin, async (req, res) => {
    const {firstName, lastName, email, password, phone } = req.body;
    

    // Validation
    if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({ success: false, error: "Missing required fields" });
    }
    if (!email.includes('@')) {
        return res.status(400).json({ success: false, error: "Invalid email" });
    }

    try {
        // Check if email already exists
        const existing = await conn.query("SELECT id FROM user WHERE email = ?", [email]);
        if (existing.length) {
            return res.status(400).json({ success: false, error: "Email already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, saltRounds);
        const result = await conn.query(
            "INSERT INTO user (first_name, last_name, email, phone, password, created_at) VALUES (?, ?, ?, ?, ?, NOW())",
            [firstName, lastName, email, phone || null, hashedPassword]
        );
        res.json({ success: true, userId: result.insertId });
    } catch (err) {
        console.log(err);
        res.status(500).json({ success: false, error: "Database error" });
    }
});

app.get('/cases', checkLogin, (req, res) => {
    let result = {}
    result.full_name = req.session.first_name + " " + req.session.last_name
    result.response = ""
    res.render('cases', result)
})


app.get('/api/cases', (req, res) => {
    conn.query("SELECT * FROM archive_table ORDER BY id DESC", (err, rows) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({ success: true, cases: rows });
    });
});


app.get('/api/dashboard/stats', (req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const currentMonth = today.slice(0, 7);

    // 1. Total cases
    conn.query("SELECT COUNT(*) as total FROM archive_table", (err, totalRows) => {
        if (err) return res.json({ success: false, error: err.message });

        // 2. Today's cases
        conn.query("SELECT COUNT(*) as today FROM archive_table WHERE DATE(created_at) = ?", [today], (err, todayRows) => {
            if (err) return res.json({ success: false, error: err.message });

            // 3. Monthly cases
            conn.query("SELECT COUNT(*) as monthly FROM archive_table WHERE DATE_FORMAT(created_at, '%Y-%m') = ?", [currentMonth], (err, monthRows) => {
                if (err) return res.json({ success: false, error: err.message });

                // 4. Total users
                conn.query("SELECT COUNT(*) as totalUsers FROM user", (err, userRows) => {
                    if (err) return res.json({ success: false, error: err.message });

                    // 5. Weekly cases (last 7 days)
                    const weekCasesQuery = `
                        SELECT DATE(created_at) as day, COUNT(*) as count 
                        FROM archive_table 
                        WHERE created_at >= CURDATE() - INTERVAL 6 DAY 
                        GROUP BY day
                    `;
                    conn.query(weekCasesQuery, (err, weekCasesData) => {
                        if (err) return res.json({ success: false, error: err.message });

                        // 6. Weekly user registrations (last 7 days)
                        const weekUsersQuery = `
                            SELECT DATE(created_at) as day, COUNT(*) as count 
                            FROM user 
                            WHERE created_at >= CURDATE() - INTERVAL 6 DAY 
                            GROUP BY day
                        `;
                        conn.query(weekUsersQuery, (err, weekUsersData) => {
                            if (err) return res.json({ success: false, error: err.message });

                            // Build arrays for last 7 days (today - 6 days ago)
                            const labels = [];
                            const casesData = [];
                            const usersData = [];

                            for (let i = 6; i >= 0; i--) {
                                const d = new Date();
                                d.setDate(d.getDate() - i);
                                const dayStr = d.toLocaleDateString('en', { weekday: 'short' });
                                labels.push(dayStr);

                                // Find case count for this day
                                const foundCase = weekCasesData.find(w => {
                                    const wDate = new Date(w.day);
                                    return wDate.toDateString() === d.toDateString();
                                });
                                casesData.push(foundCase ? foundCase.count : 0);

                                // Find user count for this day
                                const foundUser = weekUsersData.find(w => {
                                    const wDate = new Date(w.day);
                                    return wDate.toDateString() === d.toDateString();
                                });
                                usersData.push(foundUser ? foundUser.count : 0);
                            }

                            res.json({
                                success: true,
                                todayCases: todayRows[0].today,
                                monthlyCases: monthRows[0].monthly,
                                totalCases: totalRows[0].total,
                                totalUsers: userRows[0].totalUsers,
                                weekLabels: labels,
                                weeklyCases: casesData,
                                weeklyUsers: usersData   // <-- now populated with real data
                            });
                        });
                    });
                });
            });
        });
    });
});



app.get('/api/users', (req, res) => {
    conn.query("SELECT id, first_name, last_name, email, phone FROM user", (err, rows) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({ success: true, users: rows });
    });
});


app.get('/api/recent-activities', (req, res) => {
    conn.query("SELECT case_no, created_at FROM archive_table ORDER BY created_at DESC LIMIT 5", (err, cases) => {
        if (err) return res.json({ success: false });
        const activities = cases.map(c => ({
            icon: "fa-file-alt",
            title: "Case Registered",
            description: `Case ${c.case_no}`,
            timeAgo: timeAgo(new Date(c.created_at))
        }));
        res.json({ success: true, data: activities });
    });
});

function timeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    if (seconds < 60) return `${seconds} seconds ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minutes ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    return `${days} days ago`;
}


app.get('/users', checkLogin, (req, res)=>{
    let result = {}
    result.full_name = req.session.first_name + " " + req.session.last_name
    result.response = ""
    res.render('users', result)
})


app.get('/analytics',checkLogin, (req, res)=>{
    let result = {}
    result.full_name = req.session.first_name + " " + req.session.last_name
    result.response = ""
    res.render('analytics', result)
})



app.get('/settings',checkLogin, (req, res)=>{
    let result = {}
    result.full_name = req.session.first_name + " " + req.session.last_name
    result.response = ""
    res.render('settings', result)
})


app.get('/profile',checkLogin, (req, res)=>{
    let result = {}
    result.full_name = req.session.first_name + " " + req.session.last_name
    result.response = ""
    res.render('profile', result)
})

app.get('/api/settings/profile', (req, res) => {
    const userId = req.session?.userId || 1;
    conn.query("SELECT first_name, last_name, email, phone FROM user WHERE id = ?", [userId], (err, rows) => {
        if (err || rows.length === 0) return res.json({ success: false, error: 'User not found' });
        res.json({ success: true, ...rows[0] });
    });
});

app.get('/api/profile', checkLogin, (req, res) => {
    const userId = req.session.user_id;
    conn.query("SELECT first_name, last_name, email, phone, created_at FROM user WHERE id = ?", [userId], (err, rows) => {
        if (err || rows.length === 0) return res.json({ success: false, error: 'User not found' });
        res.json({ success: true, ...rows[0] });
    });
});


app.get('/logout',(req, res)=>{
    req.session.destroy()
    res.redirect('/')
})

app.get('/api/analytics/stats', (req, res) => {
    const today = new Date().toISOString().slice(0,10);
    const currentMonth = today.slice(0,7);
    const queries = {
        totalCases: "SELECT COUNT(*) as count FROM archive_table",
        activeCases: "SELECT COUNT(*) as count FROM archive_table WHERE doc_status = 'Active'",
        pendingCases: "SELECT COUNT(*) as count FROM archive_table WHERE doc_status = 'Pending'",
        closedCases: "SELECT COUNT(*) as count FROM archive_table WHERE doc_status = 'Closed'",
        totalUsers: "SELECT COUNT(*) as count FROM user",
        monthlyCases: `SELECT COUNT(*) as count FROM archive_table WHERE DATE_FORMAT(created_at, '%Y-%m') = '${currentMonth}'`
    };
    const results = {};
    let completed = 0;
    const totalQueries = Object.keys(queries).length;
    for (const [key, sql] of Object.entries(queries)) {
        conn.query(sql, (err, rows) => {
            if (err) results[key] = 0;
            else results[key] = rows[0].count;
            completed++;
            if (completed === totalQueries) {
                res.json({
                    success: true,
                    totalCases: results.totalCases,
                    activeCases: results.activeCases,
                    pendingCases: results.pendingCases,
                    closedCases: results.closedCases,
                    totalUsers: results.totalUsers,
                    monthlyCases: results.monthlyCases
                });
            }
        });
    }
});

// 2. Cases by Court (case_name)
app.get('/api/analytics/cases-by-court', (req, res) => {
    conn.query("SELECT case_name, COUNT(*) as count FROM archive_table GROUP BY case_name ORDER BY count DESC", (err, rows) => {
        if (err) return res.json({ success: false, error: err.message });
        const labels = rows.map(r => r.case_name);
        const values = rows.map(r => r.count);
        res.json({ success: true, labels, values });
    });
});

// 3. Cases by Type (case_type)
app.get('/api/analytics/cases-by-type', (req, res) => {
    conn.query("SELECT case_type, COUNT(*) as count FROM archive_table GROUP BY case_type", (err, rows) => {
        if (err) return res.json({ success: false });
        const labels = rows.map(r => r.case_type);
        const values = rows.map(r => r.count);
        res.json({ success: true, labels, values });
    });
});

// 4. Monthly Trends (last 6 months: cases & users)
app.get('/api/analytics/monthly-trends', (req, res) => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        months.push(d.toISOString().slice(0,7));
    }
    const casesPromises = months.map(month => {
        return new Promise((resolve) => {
            conn.query("SELECT COUNT(*) as count FROM archive_table WHERE DATE_FORMAT(created_at, '%Y-%m') = ?", [month], (err, rows) => {
                resolve(rows[0]?.count || 0);
            });
        });
    });
    const usersPromises = months.map(month => {
        return new Promise((resolve) => {
            conn.query("SELECT COUNT(*) as count FROM user WHERE DATE_FORMAT(created_at, '%Y-%m') = ?", [month], (err, rows) => {
                resolve(rows[0]?.count || 0);
            });
        });
    });
    Promise.all([Promise.all(casesPromises), Promise.all(usersPromises)]).then(([casesData, usersData]) => {
        const labels = months.map(m => {
            const [year, month] = m.split('-');
            return new Date(year, month-1).toLocaleString('default', { month: 'short', year: 'numeric' });
        });
        res.json({ success: true, labels, cases: casesData, users: usersData });
    }).catch(err => res.json({ success: false }));
});

// 5. Status Distribution
app.get('/api/analytics/status-distribution', (req, res) => {
    conn.query("SELECT doc_status, COUNT(*) as count FROM archive_table GROUP BY doc_status", (err, rows) => {
        if (err) return res.json({ success: false });
        const labels = rows.map(r => r.doc_status);
        const values = rows.map(r => r.count);
        res.json({ success: true, labels, values });
    });
});

// 6. Weekly Activity (last 7 days: cases & users)
app.get('/api/analytics/weekly-activity', (req, res) => {
    const weekQuery = `
        SELECT DATE(created_at) as day, COUNT(*) as count 
        FROM archive_table 
        WHERE created_at >= CURDATE() - INTERVAL 6 DAY 
        GROUP BY day
    `;
    const userWeekQuery = `
        SELECT DATE(created_at) as day, COUNT(*) as count 
        FROM user 
        WHERE created_at >= CURDATE() - INTERVAL 6 DAY 
        GROUP BY day
    `;
    conn.query(weekQuery, (err, casesWeek) => {
        if (err) return res.json({ success: false });
        conn.query(userWeekQuery, (err, usersWeek) => {
            if (err) return res.json({ success: false });
            const labels = [];
            const casesData = [];
            const usersData = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const dayStr = d.toLocaleDateString('en', { weekday: 'short' });
                labels.push(dayStr);
                const foundCase = casesWeek.find(w => new Date(w.day).toDateString() === d.toDateString());
                casesData.push(foundCase ? foundCase.count : 0);
                const foundUser = usersWeek.find(w => new Date(w.day).toDateString() === d.toDateString());
                usersData.push(foundUser ? foundUser.count : 0);
            }
            res.json({ success: true, labels, cases: casesData, users: usersData });
        });
    });
});

// 7. Recent Cases (for table)
app.get('/api/analytics/recent-cases', (req, res) => {
    const limit = req.query.limit || 10;
    conn.query("SELECT id, case_no, case_name, case_type, doc_status, created_at FROM archive_table ORDER BY id DESC LIMIT ?", [parseInt(limit)], (err, rows) => {
        if (err) return res.json({ success: false });
        res.json({ success: true, cases: rows });
    });
});


app.post('/api/users/update', async (req, res) => {
    const { id, firstName, lastName, email, phone, password } = req.body;
    if (!id || !firstName || !lastName || !email) {
        return res.status(400).json({ success: false, error: 'Missing required fields (id, firstName, lastName, email)' });
    }
    try {
        let query, params;
        if (password && password.trim() !== '') {
            // Update including password
            const hashedPassword = await bcrypt.hash(password, saltRounds);
            query = "UPDATE user SET first_name = ?, last_name = ?, email = ?, phone = ?, password = ? WHERE id = ?";
            params = [firstName, lastName, email, phone || null, hashedPassword, id];
        } else {
            // Update without changing password
            query = "UPDATE user SET first_name = ?, last_name = ?, email = ?, phone = ? WHERE id = ?";
            params = [firstName, lastName, email, phone || null, id];
        }
        conn.query(query, params, (err) => {
            if (err) return res.status(500).json({ success: false, error: err.message });
            res.json({ success: true });
        });
    } catch (err) {
        res.status(500).json({ success: false, error: 'Server error while updating user' });
    }
});

// ==================== DELETE USER ====================
app.post('/api/users/delete', (req, res) => {
    const { id, reason } = req.body;
    if (!id) {
        return res.status(400).json({ success: false, error: 'User ID is required' });
    }
    // Optional: log deletion reason (you can create a deletion_log table)
    console.log(`[DELETE USER] User ID: ${id}, Reason: ${reason || 'No reason provided'}, Time: ${new Date().toISOString()}`);
    
    // You can also insert into a log table:
    // conn.query("INSERT INTO deletion_log (user_id, reason, deleted_at) VALUES (?, ?, NOW())", [id, reason || null]);
    
    conn.query("DELETE FROM user WHERE id = ?", [id], (err) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({ success: true });
    });
});


app.get('/visitors', (req, res)=>{
    res.render('visitors')
})


app.get('/api/visitors', (req, res) => {
    conn.query("SELECT * FROM visitors ORDER BY id DESC", (err, rows) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({ success: true, visitors: rows });
    });
});

// ADD new visitor (with signature base64)
app.post('/api/visitors/add', (req, res) => {
    const { visitorName, idNumber, mobile, visitorFrom, hostName, hostOffice, signatureBase64 } = req.body;
    if (!visitorName || !idNumber || !mobile || !visitorFrom || !hostName) {
        return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const query = `INSERT INTO visitors (visitor_name, id_number, mobile, visitor_from, host_name, host_office, signature_base64) 
                   VALUES (?, ?, ?, ?, ?, ?, ?)`;
    conn.query(query, [visitorName, idNumber, mobile, visitorFrom, hostName, hostOffice, signatureBase64 || null], (err, result) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({ success: true, visitorId: result.insertId });
    });
});

// SIGN OUT visitor (update out_time)
app.put('/api/visitors/signout/:id', (req, res) => {
    const { id } = req.params;
    conn.query("UPDATE visitors SET out_time = NOW() WHERE id = ? AND out_time IS NULL", [id], (err, result) => {
        if (err) return res.status(500).json({ success: false, error: err.message });
        if (result.affectedRows === 0) return res.status(404).json({ success: false, error: 'Visitor not found or already signed out' });
        res.json({ success: true });
    });
});


app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
