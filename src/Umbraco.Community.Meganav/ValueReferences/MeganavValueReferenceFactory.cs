using Umbraco.Cms.Core.Models.Editors;
using Umbraco.Cms.Core.PropertyEditors;
using Umbraco.Cms.Core.Serialization;
using Umbraco.Community.Meganav.Models;

namespace Umbraco.Community.Meganav.ValueReferences;

internal class MeganavValueReferenceFactory : IDataValueReferenceFactory, IDataValueReference
{
    private readonly IJsonSerializer _jsonSerializer;

    public MeganavValueReferenceFactory(IJsonSerializer jsonSerializer)
    {
        _jsonSerializer = jsonSerializer;
    }

    public bool IsForEditor(IDataEditor? dataEditor)
    {
        return dataEditor?.Alias.Equals(Constants.PropertyEditorAlias) == true;
    }

    public IDataValueReference GetDataValueReference()
    {
        return this;
    }

    public IEnumerable<UmbracoEntityReference> GetReferences(object? value)
    {
        if ((value is string stringValue) == false)
        {
            return [];
        }

        var entities = _jsonSerializer.Deserialize<IEnumerable<MeganavEntity>>(stringValue);

        if (entities == null)
        {
            return [];
        }

        return GetReferences(entities);
    }

    private IEnumerable<UmbracoEntityReference> GetReferences(IEnumerable<MeganavEntity> entities)
    {
        foreach (var entity in entities)
        {
            if (entity.Children != null)
            {
                var references = GetReferences(entity.Children);

                foreach (var reference in references)
                {
                    yield return reference;
                }
            }

            if (entity.Udi != null)
            {
                yield return new UmbracoEntityReference(entity.Udi);
            }
        }
    }
}
