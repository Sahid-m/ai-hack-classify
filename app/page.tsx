"use client"

import type React from "react"

import { API_URL_FLASK } from "@/components/API_URL"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Brain,
  Camera,
  CheckCircle,
  Clock,
  Cloud,
  Cpu,
  Database,
  Download,
  ExternalLink,
  Eye,
  Settings,
  Sparkles,
  Upload,
  Zap,
} from "lucide-react"
import { useEffect, useState } from "react"

interface Model {
  id: string
  prompt: string
  status: "training" | "completed" | "failed"
  progress: number
  createdAt: Date
  completedAt?: Date
  accuracy?: number
  endpoint?: string
  currentStep?: number
}

const PIPELINE_STEPS = [
  { name: "Enriching Prompt", icon: Zap, color: "blue", description: "AI analyzes and expands your request" },
  { name: "Getting 2D Images & 3D Models", icon: Database, color: "green", description: "Sourcing assets from OpenAI" },
  { name: "Setting Up Unreal Engine", icon: Settings, color: "purple", description: "Configuring 3D environments" },
  { name: "Multi-Perspective Rendering", icon: Camera, color: "orange", description: "Capturing synthetic images" },
  { name: "Training Model", icon: Cpu, color: "red", description: "Processing neural networks" },
  { name: "Deploying", icon: Cloud, color: "teal", description: "Publishing to API endpoints" },
]

export default function YoloInstant() {
  const [currentPage, setCurrentPage] = useState<"landing" | "dashboard" | "results" | "api-explorer">("landing")
  const [prompt, setPrompt] = useState("")
  const [models, setModels] = useState<Model[]>([])
  const [selectedModel, setSelectedModel] = useState<Model | null>(null)
  const [notifications, setNotifications] = useState<string[]>([])
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isDetecting, setIsDetecting] = useState(false)
  const [detectionResult, setDetectionResult] = useState<string | null>(null)
  const [confidence, setConfidence] = useState("0.25")
  const [iou, setIou] = useState("0.7")
  const [format, setFormat] = useState("png")
  const [scale, setScale] = useState("1.0")

  useEffect(() => {
    const interval = setInterval(() => {
      setModels((prevModels) =>
        prevModels.map((model) => {
          if (model.status === "training") {
            const newProgress = Math.min(model.progress + 1.67, 100) // 1 minute = 60 seconds, so ~1.67% per second
            const currentStep = Math.floor((newProgress / 100) * PIPELINE_STEPS.length)

            if (newProgress >= 100) {
              const completedModel = {
                ...model,
                status: "completed" as const,
                progress: 100,
                currentStep: PIPELINE_STEPS.length - 1,
                completedAt: new Date(),
                accuracy: 90 + Math.random() * 8, // Random accuracy between 90-98%
                endpoint: `${API_URL_FLASK}/v1/models/${model.id}`,
              }

              setNotifications((prev) => [...prev, `Model "${model.prompt}" training completed!`])

              return completedModel
            }

            return { ...model, progress: newProgress, currentStep }
          }
          return model
        }),
      )
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!prompt.trim()) return

    const newModel: Model = {
      id: Math.random().toString(36).substr(2, 8),
      prompt: prompt.trim(),
      status: "training",
      progress: 0,
      createdAt: new Date(),
      currentStep: 0,
    }

    setModels((prev) => [newModel, ...prev])
    setPrompt("")
    setCurrentPage("dashboard")
  }

  const handleModelClick = (model: Model) => {
    if (model.status === "completed") {
      setSelectedModel(model)
      setCurrentPage("results")
    }
  }

  const clearNotification = (index: number) => {
    setNotifications((prev) => prev.filter((_, i) => i !== index))
  }

  const handleDownload = () => {
    window.open(`${API_URL_FLASK}/download`, "_blank")
  }

  const handleOpenAPIExplorer = () => {
    setCurrentPage("api-explorer")
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedImage(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
      setDetectionResult(null)
    }
  }

  const handleDetect = async () => {
    if (!selectedImage || !selectedModel) return

    setIsDetecting(true)

    try {
      const formData = new FormData()
      formData.append("image", selectedImage)
      formData.append("conf", confidence)
      formData.append("iou", iou)
      formData.append("format", format)
      formData.append("scale", scale)

      const response = await fetch(`${API_URL_FLASK}/infer`, {
        method: "POST",
        headers: {
          "bypass-tunnel-reminder": "asdf"
        },
        body: formData,
      })

      if (response.ok) {
        const blob = await response.blob()
        const resultUrl = URL.createObjectURL(blob)
        setDetectionResult(resultUrl)
      } else {
        console.error("Detection failed")
      }
    } catch (error) {
      console.error("Error during detection:", error)
    } finally {
      setIsDetecting(false)
    }
  }

  if (currentPage === "api-explorer") {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-accent-foreground" />
                </div>
                <span className="text-xl font-bold text-foreground">yolo.instant</span>
                <Badge variant="secondary" className="ml-2">
                  API Explorer
                </Badge>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline" onClick={() => setCurrentPage("results")}>
                  Back to Results
                </Button>
                <Button variant="outline" onClick={() => setCurrentPage("dashboard")}>
                  Dashboard
                </Button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">API Explorer</h1>
            <p className="text-muted-foreground">
              Test your model "{selectedModel?.prompt}" by uploading an image and running detection
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            {/* Input Section */}
            <Card className="border-border">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Upload & Configure</h3>

                {/* Image Upload */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Upload Image</label>
                    <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                      {imagePreview ? (
                        <div className="space-y-4">
                          <img
                            src={imagePreview || "/placeholder.svg"}
                            alt="Preview"
                            className="max-w-full max-h-48 mx-auto rounded-lg"
                          />
                          <Button
                            variant="outline"
                            onClick={() => {
                              setSelectedImage(null)
                              setImagePreview(null)
                              setDetectionResult(null)
                            }}
                          >
                            Change Image
                          </Button>
                        </div>
                      ) : (
                        <div>
                          <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                          <p className="text-muted-foreground mb-2">Click to upload an image</p>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden"
                            id="image-upload"
                          />
                          <Button variant="outline" onClick={() => document.getElementById("image-upload")?.click()}>
                            Choose File
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Parameters */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Confidence Threshold</label>
                      <Input
                        type="number"
                        min="0"
                        max="1"
                        step="0.01"
                        value={confidence}
                        onChange={(e) => setConfidence(e.target.value)}
                        placeholder="0.25"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">IoU Threshold</label>
                      <Input
                        type="number"
                        min="0"
                        max="1"
                        step="0.01"
                        value={iou}
                        onChange={(e) => setIou(e.target.value)}
                        placeholder="0.7"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Output Format</label>
                      <Input type="text" value={format} onChange={(e) => setFormat(e.target.value)} placeholder="png" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-1">Scaling Factor</label>
                      <Input
                        type="number"
                        min="0.1"
                        max="2.0"
                        step="0.1"
                        value={scale}
                        onChange={(e) => setScale(e.target.value)}
                        placeholder="1.0"
                      />
                    </div>
                  </div>

                  {/* Detect Button */}
                  <Button
                    onClick={handleDetect}
                    disabled={!selectedImage || isDetecting}
                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                  >
                    {isDetecting ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Detecting...
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4 mr-2" />
                        Detect Objects
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Results Section */}
            <Card className="border-border">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4">Detection Results</h3>

                {detectionResult ? (
                  <div className="space-y-4">
                    <img
                      src={detectionResult || "/placeholder.svg"}
                      alt="Detection Result"
                      className="w-full rounded-lg border border-border"
                    />
                    <div className="text-sm text-muted-foreground">
                      Detection completed successfully. Objects have been identified and annotated in the image above.
                    </div>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-border rounded-lg p-12 text-center">
                    <Eye className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">
                      Upload an image and click "Detect Objects" to see the results here
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* API Information */}
          <Card className="mt-8 border-border">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">API Information</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-medium text-foreground mb-2">Endpoint</h4>
                  <div className="bg-muted rounded-lg p-3">
                    <code className="text-sm font-mono">{selectedModel?.endpoint}/infer</code>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium text-foreground mb-2">Method</h4>
                  <Badge variant="secondary">POST</Badge>
                </div>
              </div>

              <div className="mt-4">
                <h4 className="font-medium text-foreground mb-2">Parameters</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <code className="bg-muted px-2 py-1 rounded">image</code> - Image file (multipart/form-data)
                  </div>
                  <div>
                    <code className="bg-muted px-2 py-1 rounded">conf</code> - Confidence threshold (optional, default:
                    0.25)
                  </div>
                  <div>
                    <code className="bg-muted px-2 py-1 rounded">iou</code> - IoU threshold (optional, default: 0.7)
                  </div>
                  <div>
                    <code className="bg-muted px-2 py-1 rounded">format</code> - Output format: 'png' or 'jpg'
                    (optional, default: png)
                  </div>
                  <div>
                    <code className="bg-muted px-2 py-1 rounded">scale</code> - Scaling factor for labels (optional,
                    default: 1.0)
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  if (currentPage === "landing") {
    return (
      <div className="min-h-screen bg-background">
        {/* Header */}
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-accent-foreground" />
                </div>
                <span className="text-xl font-bold text-foreground">yolo.instant</span>
              </div>
              <div className="flex items-center space-x-4">
                <Badge variant="secondary" className="text-xs">
                  Powered by NVIDIA Research
                </Badge>
                {models.length > 0 && (
                  <Button variant="outline" onClick={() => setCurrentPage("dashboard")}>
                    Dashboard
                  </Button>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Hero Section with Prominent Prompt */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-20">
            <h1 className="text-5xl sm:text-7xl font-bold text-foreground mb-6 text-balance">
              Train AI Models
              <span className="text-accent block">Instantly</span>
            </h1>
            <p className="text-xl text-muted-foreground mb-12 max-w-3xl mx-auto text-pretty">
              Generate synthetic datasets using 3D models and AI, then train custom classification models in minutes. No
              data collection, no manual labeling—just describe what you want to classify.
            </p>

            <div className="max-w-4xl mx-auto mb-16">
              <Card className="border-2 border-accent/20 shadow-2xl bg-card/50 backdrop-blur-sm">
                <CardContent className="p-12">
                  <form onSubmit={handleSubmit} className="space-y-8">
                    <div className="text-left">
                      <label htmlFor="prompt" className="block text-lg font-semibold text-foreground mb-4">
                        Describe your classification task
                      </label>
                      <Input
                        id="prompt"
                        type="text"
                        placeholder="e.g., I want a model to classify wild animals in different environments"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        className="text-lg py-6 px-6 border-2 border-border focus:border-accent transition-colors"
                      />
                    </div>
                    <Button
                      type="submit"
                      size="lg"
                      className="w-full bg-accent hover:bg-accent/90 text-accent-foreground py-6 text-lg font-semibold"
                      disabled={!prompt.trim()}
                    >
                      <Zap className="w-5 h-5 mr-2" />
                      Generate Model Instantly
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="py-16 border-t border-border">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-foreground mb-4">How It Works</h2>
              <p className="text-lg text-muted-foreground">
                Our advanced pipeline transforms your prompt into a production-ready model
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {PIPELINE_STEPS.map((step, index) => {
                const StepIcon = step.icon
                return (
                  <Card key={index} className="border-border hover:shadow-lg transition-shadow">
                    <CardContent className="p-6">
                      <div
                        className={`w-12 h-12 bg-${step.color}-100 rounded-lg flex items-center justify-center mb-4`}
                      >
                        <StepIcon className={`w-6 h-6 text-${step.color}-600`} />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">{step.name}</h3>
                      <p className="text-muted-foreground text-sm">{step.description}</p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-16 text-center border-t border-border">
            <div>
              <div className="text-3xl font-bold text-foreground">10K+</div>
              <div className="text-sm text-muted-foreground">Models Trained</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-foreground">95%</div>
              <div className="text-sm text-muted-foreground">Avg Accuracy</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-foreground">2min</div>
              <div className="text-sm text-muted-foreground">Avg Training Time</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-foreground">100+</div>
              <div className="text-sm text-muted-foreground">Categories Supported</div>
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (currentPage === "dashboard") {
    return (
      <div className="min-h-screen bg-background">
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-accent-foreground" />
                </div>
                <span className="text-xl font-bold text-foreground">yolo.instant</span>
              </div>
              <div className="flex items-center space-x-2">
                {/* Notifications */}
                {notifications.length > 0 && (
                  <div className="relative">
                    <Bell className="w-5 h-5 text-accent" />
                    <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full text-xs flex items-center justify-center text-white">
                      {notifications.length}
                    </div>
                  </div>
                )}
                <Button variant="outline" onClick={() => setCurrentPage("landing")}>
                  New Model
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Notifications */}
        {notifications.length > 0 && (
          <div className="bg-green-50 border-b border-green-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
              {notifications.map((notification, index) => (
                <div key={index} className="flex items-center justify-between text-sm text-green-800">
                  <span>{notification}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => clearNotification(index)}
                    className="text-green-600 hover:text-green-800"
                  >
                    ×
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">Model Dashboard</h1>
            <p className="text-muted-foreground">Track your model training progress and access completed models</p>
          </div>

          {models.length === 0 ? (
            <Card className="border-border">
              <CardContent className="p-12 text-center">
                <Brain className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No models yet</h3>
                <p className="text-muted-foreground mb-4">Start by creating your first AI classification model</p>
                <Button onClick={() => setCurrentPage("landing")}>Create Model</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6">
              {models.map((model) => (
                <Card
                  key={model.id}
                  className={`border-border transition-all duration-200 ${model.status === "completed" ? "hover:shadow-md cursor-pointer" : ""
                    }`}
                  onClick={() => handleModelClick(model)}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-foreground mb-1">{model.prompt}</h3>
                        <p className="text-sm text-muted-foreground">Started {model.createdAt.toLocaleString()}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {model.status === "training" && (
                          <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                            <Clock className="w-3 h-3 mr-1" />
                            Training
                          </Badge>
                        )}
                        {model.status === "completed" && (
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Ready
                          </Badge>
                        )}
                        {model.status === "failed" && (
                          <Badge variant="secondary" className="bg-red-100 text-red-800">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Failed
                          </Badge>
                        )}
                      </div>
                    </div>

                    {model.status === "training" && (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Overall Progress</span>
                            <span className="text-foreground">{Math.round(model.progress)}%</span>
                          </div>
                          <Progress value={model.progress} className="h-2" />
                          <p className="text-xs text-muted-foreground">
                            Estimated time remaining: {Math.max(0, Math.ceil((100 - model.progress) * 0.6))} seconds
                          </p>
                        </div>

                        <div className="border-t border-border pt-4">
                          <h4 className="text-sm font-medium text-foreground mb-3">Pipeline Progress</h4>
                          <div className="space-y-3">
                            {PIPELINE_STEPS.map((step, index) => {
                              const StepIcon = step.icon
                              const isActive = model.currentStep === index
                              const isCompleted = (model.currentStep || 0) > index
                              const stepProgress = isActive
                                ? ((model.progress % (100 / PIPELINE_STEPS.length)) / (100 / PIPELINE_STEPS.length)) *
                                100
                                : 0

                              return (
                                <div key={index} className="flex items-center space-x-3">
                                  <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${isCompleted ? "bg-green-100" : isActive ? `bg-${step.color}-100` : "bg-gray-100"
                                      }`}
                                  >
                                    <StepIcon
                                      className={`w-4 h-4 ${isCompleted
                                        ? "text-green-600"
                                        : isActive
                                          ? `text-${step.color}-600`
                                          : "text-gray-400"
                                        }`}
                                    />
                                  </div>
                                  <div className="flex-1">
                                    <div className="flex items-center justify-between">
                                      <span
                                        className={`text-sm font-medium ${isCompleted || isActive ? "text-foreground" : "text-muted-foreground"
                                          }`}
                                      >
                                        {step.name}
                                      </span>
                                      {isCompleted && <CheckCircle className="w-4 h-4 text-green-600" />}
                                      {isActive && (
                                        <div className="flex items-center space-x-2">
                                          <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
                                          <span className="text-xs text-blue-600">{Math.round(stepProgress)}%</span>
                                        </div>
                                      )}
                                    </div>
                                    <p
                                      className={`text-xs ${isCompleted || isActive ? "text-muted-foreground" : "text-gray-400"
                                        }`}
                                    >
                                      {step.description}
                                    </p>
                                    {isActive && (
                                      <div className="mt-1">
                                        <Progress value={stepProgress} className="h-1" />
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {model.status === "completed" && (
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Accuracy:</span>
                          <div className="font-semibold text-foreground">{model.accuracy?.toFixed(1)}%</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Completed:</span>
                          <div className="font-semibold text-foreground">{model.completedAt?.toLocaleTimeString()}</div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Status:</span>
                          <div className="font-semibold text-green-600">Ready to use</div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-accent-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">yolo.instant</span>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" onClick={() => setCurrentPage("dashboard")}>
                Back to Dashboard
              </Button>
              <Button variant="outline" onClick={() => setCurrentPage("landing")}>
                New Model
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">Model Ready!</h1>
          <p className="text-muted-foreground">
            Your classification model for <span className="font-medium text-foreground">"{selectedModel?.prompt}"</span>{" "}
            has been successfully trained and deployed.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          <Card className="border-border">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">API Endpoint</h3>
              <div className="bg-muted rounded-lg p-4 mb-4">
                <code className="text-sm text-foreground font-mono break-all">{selectedModel?.endpoint}</code>
              </div>
              <Button className="w-full bg-transparent" variant="outline" onClick={handleOpenAPIExplorer}>
                <ExternalLink className="w-4 h-4 mr-2" />
                Open in API Explorer
              </Button>
            </CardContent>
          </Card>

          <Card className="border-border">
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Download Model</h3>
              <div className="space-y-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Model Size:</span>
                  <span className="text-foreground">247 MB</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Accuracy:</span>
                  <span className="text-foreground">{selectedModel?.accuracy?.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Format:</span>
                  <span className="text-foreground">PyTorch (.pth)</span>
                </div>
              </div>
              <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" />
                Download Weights
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-8 border-border">
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Training Summary</h3>
            <div className="grid md:grid-cols-4 gap-6 text-center">
              <div>
                <div className="text-2xl font-bold text-foreground">12,847</div>
                <div className="text-sm text-muted-foreground">Synthetic Images</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">23</div>
                <div className="text-sm text-muted-foreground">Classes Detected</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">1.0min</div>
                <div className="text-sm text-muted-foreground">Training Time</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-foreground">{selectedModel?.accuracy?.toFixed(1)}%</div>
                <div className="text-sm text-muted-foreground">Test Accuracy</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
