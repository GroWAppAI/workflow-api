import React, { useState, useEffect, useCallback } from 'react';
import { 
  DndContext, 
  closestCenter, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors 
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy 
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  GripVertical, 
  Eye as EyeIcon, 
  Download, 
  Upload,
  Trash2,
  Plus,
  Save,
  Edit,
  X,
  Check,
  AlertCircle
} from 'lucide-react';
import apiService from '../services/apiService';

// Sortable Step Component for Drag and Drop
const SortableStep = ({ step, index, onUpdate, onDelete }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: step.id || `step-${index}` });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-gray-800 border border-gray-700 rounded-lg p-4 mb-3 ${
        isDragging ? 'shadow-lg' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab hover:cursor-grabbing text-gray-400 hover:text-gray-300"
        >
          <GripVertical size={16} />
        </div>

        <div className="flex-1">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Step name"
              value={step.name}
              onChange={(e) => onUpdate(index, { ...step, name: e.target.value })}
              className="modern-input"
            />
            <select
              value={step.role}
              onChange={(e) => onUpdate(index, { ...step, role: e.target.value })}
              className="modern-input"
            >
              <option value="developer">Developer</option>
              <option value="qa-engineer">QA Engineer</option>
              <option value="manager">Manager</option>
              <option value="user">User</option>
            </select>
          </div>
        </div>

        <button
          onClick={() => onDelete(index)}
          className="text-red-400 hover:text-red-300 p-1"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

// Mermaid Preview Component
const MermaidPreview = ({ diagram, title = "Workflow Preview" }) => {
  const [svg, setSvg] = useState('');

  useEffect(() => {
    const renderDiagram = async () => {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: 'dark',
          flowchart: {
            useMaxWidth: true,
            htmlLabels: true
          }
        });

        const { svg: renderedSvg } = await mermaid.render('mermaid-diagram', diagram);
        setSvg(renderedSvg);
      } catch (error) {
        console.error('Mermaid rendering error:', error);
        setSvg('<div class="text-red-400">Error rendering diagram</div>');
      }
    };

    if (diagram) {
      renderDiagram();
    }
  }, [diagram]);

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg p-4">
      <h3 className="text-lg font-semibold text-white mb-4">{title}</h3>
      <div
        className="bg-gray-800 rounded-lg p-4 overflow-auto"
        dangerouslySetInnerHTML={{ __html: svg }}
      />
    </div>
  );
};

// Validation Feedback Component
const ValidationFeedback = ({ validationResult, isValidating }) => {
  if (isValidating) {
    return (
      <div className="flex items-center gap-2 text-blue-400">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-400"></div>
        Validating...
      </div>
    );
  }

  if (!validationResult) return null;

  if (validationResult.isValid) {
    return (
      <div className="flex items-center gap-2 text-green-400">
        <Check size={16} />
        Template is valid
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 text-red-400">
      <AlertCircle size={16} />
      Validation failed: {validationResult.errors?.join(', ')}
    </div>
  );
};

// Template Preview Modal
const TemplatePreviewModal = ({ template, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-white">{template.name}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white"
          >
            <X size={24} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-medium text-white mb-2">Description</h3>
            <p className="text-gray-300">{template.description}</p>
          </div>

          <div>
            <h3 className="text-lg font-medium text-white mb-2">Steps</h3>
            <div className="space-y-2">
              {template.steps?.map((step, index) => (
                <div key={index} className="bg-gray-800 p-3 rounded">
                  <div className="flex justify-between items-center">
                    <span className="text-white font-medium">{step.name}</span>
                    <span className="text-gray-400 text-sm">{step.role}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const TemplateManager = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  const [mermaidDiagram, setMermaidDiagram] = useState('');
  const [validationResult, setValidationResult] = useState(null);
  const [isValidating, setIsValidating] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    deviceType: 'web-app',
    steps: [
      {
        id: `step-${Date.now()}-0`,
        name: '',
        role: 'developer',
        triggerUrl: '',
        condition: '',
        order: 0,
        isRequired: true,
        description: ''
      }
    ],
    metadata: {
      version: '1.0.0',
      author: '',
      tags: [],
      complexity: 'medium'
    }
  });

  const [validationErrors, setValidationErrors] = useState({});

  // DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Mermaid diagram generation
  const generateMermaidDiagram = useCallback((template) => {
    if (!template.steps || template.steps.length === 0) {
      return 'graph TD\n    A[No Steps] --> B[Add Steps]';
    }

    let mermaid = 'graph TD\n';
    
    template.steps.forEach((step, index) => {
      const nodeId = `step${index}`;
      const nextNodeId = index < template.steps.length - 1 ? `step${index + 1}` : 'end';
      
      mermaid += `    ${nodeId}[${step.name}<br/>Role: ${step.role}] --> ${nextNodeId}\n`;
    });

    mermaid += '    end[End]';
    return mermaid;
  }, []);

  // Enhanced validation with real-time feedback
  const validateTemplateRealTime = useCallback(async (template) => {
    setIsValidating(true);
    try {
      const result = await apiService.validateTemplate({ steps: template.steps });
      setValidationResult(result);
      return result.isValid;
    } catch (error) {
      setValidationResult({ isValid: false, errors: [error.message] });
      return false;
    } finally {
      setIsValidating(false);
    }
  }, []);

  // DnD handlers
  const handleDragEnd = useCallback((event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setFormData(prev => ({
        ...prev,
        steps: arrayMove(prev.steps, active.data.current.sortable.index, over.data.current.sortable.index)
      }));
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, []);

  // Real-time Mermaid diagram update
  useEffect(() => {
    if (formData.steps.length > 0) {
      const diagram = generateMermaidDiagram(formData);
      setMermaidDiagram(diagram);
    }
  }, [formData, generateMermaidDiagram]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const data = await apiService.getTemplates();
      setTemplates(data);
    } catch (error) {
      setError('Failed to fetch templates');
      console.error('Error fetching templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const validateForm = async () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Template name is required';
    }

    if (!formData.description.trim()) {
      errors.description = 'Template description is required';
    }

    if (!formData.steps.length) {
      errors.steps = 'At least one step is required';
    } else {
      formData.steps.forEach((step, index) => {
        if (!step.name.trim()) {
          errors[`step_${index}_name`] = 'Step name is required';
        }
        if (!step.role.trim()) {
          errors[`step_${index}_role`] = 'Step role is required';
        }
      });
    }

    setValidationErrors(errors);

    // Real-time validation with API
    if (Object.keys(errors).length === 0) {
      try {
        const isValid = await validateTemplateRealTime(formData);
        if (!isValid) {
          errors.api = 'Template validation failed';
        }
      } catch (error) {
        errors.api = 'Validation service unavailable';
      }
    }

    return Object.keys(errors).length === 0;
  };

  const handleCreateTemplate = async () => {
    if (!(await validateForm())) return;

    try {
      await apiService.createTemplate(formData);
      setShowCreateModal(false);
      resetForm();
      fetchTemplates();
    } catch (error) {
      setError('Failed to create template');
    }
  };

  const handleUpdateTemplate = async () => {
    if (!(await validateForm())) return;

    try {
      await apiService.updateTemplate(selectedTemplate.id, formData);
      setShowEditModal(false);
      resetForm();
      fetchTemplates();
    } catch (error) {
      setError('Failed to update template');
    }
  };

  const handleDeleteTemplate = async () => {
    try {
      await apiService.deleteTemplate(selectedTemplate.id);
      setShowDeleteModal(false);
      fetchTemplates();
    } catch (error) {
      setError('Failed to delete template');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      deviceType: 'web-app',
      steps: [
        {
          id: `step-${Date.now()}-0`,
          name: '',
          role: 'developer',
          triggerUrl: '',
          condition: '',
          order: 0,
          isRequired: true,
          description: ''
        }
      ],
      metadata: {
        version: '1.0.0',
        author: '',
        tags: [],
        complexity: 'medium'
      }
    });
    setValidationErrors({});
    setValidationResult(null);
  };

  const addStep = () => {
    setFormData(prev => ({
      ...prev,
      steps: [
        ...prev.steps,
        {
          id: `step-${Date.now()}-${prev.steps.length}`,
          name: '',
          role: 'developer',
          triggerUrl: '',
          condition: '',
          order: prev.steps.length,
          isRequired: true,
          description: ''
        }
      ]
    }));
  };

  const removeStep = (index) => {
    setFormData(prev => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index)
    }));
  };

  const updateStep = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      steps: prev.steps.map((step, i) => 
        i === index ? { ...step, [field]: value } : step
      )
    }));
  };

  const handleEditTemplate = (template) => {
    setSelectedTemplate(template);
    setFormData({
      name: template.name,
      description: template.description,
      deviceType: template.deviceType,
      steps: template.steps || [],
      metadata: template.metadata || {}
    });
    setShowEditModal(true);
  };

  const handlePreviewTemplate = (template) => {
    setSelectedTemplate(template);
    setShowPreviewModal(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Template Management</h2>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus size={16} />
          Create Template
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-900 border border-red-700 text-red-200 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Templates List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template) => (
          <div key={template.id} className="bg-gray-800 border border-gray-700 rounded-lg p-4">
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-lg font-semibold text-white">{template.name}</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => handlePreviewTemplate(template)}
                  className="text-blue-400 hover:text-blue-300 p-1"
                >
                  <EyeIcon size={16} />
                </button>
                <button
                  onClick={() => handleEditTemplate(template)}
                  className="text-yellow-400 hover:text-yellow-300 p-1"
                >
                  <Edit size={16} />
                </button>
              </div>
            </div>
            <p className="text-gray-300 text-sm mb-3">{template.description}</p>
            <div className="flex justify-between items-center text-sm text-gray-400">
              <span>{template.steps?.length || 0} steps</span>
              <span>{template.deviceType}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold text-white">
                {showCreateModal ? 'Create Template' : 'Edit Template'}
              </h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setShowEditModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Form */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Template Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full modern-input"
                    placeholder="Enter template name"
                  />
                  {validationErrors.name && (
                    <p className="text-red-400 text-sm mt-1">{validationErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full modern-input"
                    rows={3}
                    placeholder="Enter template description"
                  />
                  {validationErrors.description && (
                    <p className="text-red-400 text-sm mt-1">{validationErrors.description}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-white mb-2">
                    Device Type
                  </label>
                  <select
                    value={formData.deviceType}
                    onChange={(e) => setFormData(prev => ({ ...prev, deviceType: e.target.value }))}
                    className="w-full modern-input"
                  >
                    <option value="web-app">Web App</option>
                    <option value="mobile-app">Mobile App</option>
                    <option value="microservice">Microservice</option>
                    <option value="api">API</option>
                  </select>
                </div>

                {/* Steps */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <label className="block text-sm font-medium text-white">
                      Workflow Steps
                    </label>
                    <button
                      onClick={addStep}
                      className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1"
                    >
                      <Plus size={14} />
                      Add Step
                    </button>
                  </div>

                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={formData.steps.map((step, index) => step.id || `step-${index}`)}
                      strategy={verticalListSortingStrategy}
                    >
                      {formData.steps.map((step, index) => (
                        <SortableStep
                          key={step.id || `step-${index}`}
                          step={step}
                          index={index}
                          onUpdate={(index, updatedStep) => {
                            setFormData(prev => ({
                              ...prev,
                              steps: prev.steps.map((s, i) => i === index ? updatedStep : s)
                            }));
                          }}
                          onDelete={removeStep}
                        />
                      ))}
                    </SortableContext>
                  </DndContext>

                  {validationErrors.steps && (
                    <p className="text-red-400 text-sm mt-1">{validationErrors.steps}</p>
                  )}
                </div>

                {/* Validation Feedback */}
                <ValidationFeedback validationResult={validationResult} isValidating={isValidating} />

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4">
                  <button
                    onClick={showCreateModal ? handleCreateTemplate : handleUpdateTemplate}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <Save size={16} />
                    {showCreateModal ? 'Create' : 'Update'}
                  </button>
                  <button
                    onClick={() => {
                      setShowCreateModal(false);
                      setShowEditModal(false);
                      resetForm();
                    }}
                    className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </div>

              {/* Preview */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <button
                    onClick={() => setShowPreview(!showPreview)}
                    className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1"
                  >
                    <EyeIcon size={16} />
                    {showPreview ? 'Hide' : 'Show'} Preview
                  </button>
                </div>

                {showPreview && (
                  <MermaidPreview diagram={mermaidDiagram} title="Workflow Preview" />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      <TemplatePreviewModal
        template={selectedTemplate}
        isOpen={showPreviewModal}
        onClose={() => setShowPreviewModal(false)}
      />
    </div>
  );
};

export default TemplateManager; 