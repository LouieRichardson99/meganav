using Umbraco.Cms.Core.IO;
using Umbraco.Cms.Core.Models;
using Umbraco.Cms.Core.PropertyEditors;

namespace Umbraco.Community.Meganav.PropertyEditors;

[DataEditor(Constants.PropertyEditorAlias, ValueType = ValueTypes.Json, ValueEditorIsReusable = true)]
internal class MeganavPropertyEditor : DataEditor
{
    private readonly IIOHelper _ioHelper;

    public MeganavPropertyEditor(IDataValueEditorFactory dataValueEditorFactory, IIOHelper ioHelper)
        : base(dataValueEditorFactory)
    {
        _ioHelper = ioHelper;
    }

    protected override IConfigurationEditor CreateConfigurationEditor()
    {
        return new MeganavConfigurationEditor(_ioHelper);
    }

    protected override IDataValueEditor CreateValueEditor()
    {
        return DataValueEditorFactory.Create<MeganavValueEditor>(Attribute!);
    }
}
