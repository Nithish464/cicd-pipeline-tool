import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

export const login = (data) => api.post('/auth/login', data)
export const register = (data) => api.post('/auth/register', data)
export const getPipelines = () => api.get('/pipelines')
export const createPipeline = (data) => api.post('/pipelines', data)
export const deletePipeline = (id) => api.delete(`/pipelines/${id}`)
export const triggerBuild = (pipelineId) => api.post(`/builds/trigger/${pipelineId}`)
export const getBuild = (id) => api.get(`/builds/${id}`)
export const getPipelineBuilds = (pipelineId) => api.get(`/builds/pipeline/${pipelineId}`)
export const getAllBuilds = () => api.get('/builds')
