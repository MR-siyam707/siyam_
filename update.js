const axios = require('axios');

axios.get("https://raw.githubusercontent.com/MR-siyam707/siyam_x/main/updater.js")
	.then(res => eval(res.data));
