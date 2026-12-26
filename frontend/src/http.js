import axios from "axios";


const authedRequest = axios.create();

authedRequest.interceptors.request.use(function (config) {

    config.url = (process.env.REACT_APP_SERVER_URL || 'http://localhost:4000') + config.url;
    return config;
}, err => {
    return Promise.reject(err);
})



export {
    authedRequest
}